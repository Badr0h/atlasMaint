# Rapport DevOps — AtlasMaint

EMSI · Projet DevOps individuel · Décembre 2026
Étudiant : Badreddine Oussaih
Formateur : Said WAHID
Dépôt : https://github.com/Badr0h/atlasMaint
Dernière vérification : 31 décembre 2026

## 1. Objet

Industrialiser AtlasMaint, une GMAO de data center déjà livrée, sans ajouter de fonction métier : CI/CD, Infrastructure as Code, Kubernetes, monitoring et DevSecOps.

Ce rapport distingue trois états : **Fait** (exécuté et vérifié), **Partiel**, et **Préparé** (code écrit mais jamais exécuté sur la cible).

## 2. Fiche d'évaluation

| Livrable | Critère d'acceptation | État | Preuve ou manque |
|---|---|---|---|
| Dépôt Git structuré | Branches protégées, README, historique clair | Fait | `main`, `recette`, `develop` : pull request, 1 revue et contrôles obligatoires |
| Pipeline CI/CD | Exécution automatique, tests et scans réussis | Fait | CI verte ; recette et dev déployés automatiquement sur Azure ; production après validation manuelle |
| Code d'infrastructure | Recréation complète en une commande | Fait | Plateforme locale détruite puis recréée par `platform-down.ps1` (23 s) et `platform-up.ps1` (10 min 23 s). La plateforme Azure a été créée par `cloud-up.ps1`, sans destruction puis recréation |
| Application déployée | Recette et production accessibles, rollback démontré | Fait | Recette et production en ligne sur Azure ; retour arrière de la recette en 106 s |
| Tableaux de bord et alertes | Indicateurs visibles, 3 alertes testées | Fait | Grafana et 3 alertes en local ; alerte `ApiDown` aussi reçue sur Azure |
| Documentation et rapport | Guide, architecture, rapport final | Fait | `docs/devops/` et ce rapport |

Pondération : pipeline et IaC 35 %, cloud et monitoring 30 %, sécurité 10 %, documentation 10 %, soutenance 15 %.

## 3. Exigences

| ID | Exigence | Réalisation | État |
|---|---|---|---|
| CI-01 | Déclenchement push et pull request | `ci.yml` sur toutes les branches | Fait |
| CI-02 | Compilation, tests, couverture | Maven + JaCoCo (seuil 40 %), Vitest (13 tests), lint et build | Fait |
| CI-03 | Qualité de code | SonarCloud sur les pull requests et `main`, avec attente du quality gate | Fait |
| CI-04 | Image Docker versionnée | GHCR, tags SHA et branche, publiées après le scan Trivy | Fait |
| CD-01 | Recette automatique, production manuelle | `cd.yml` : recette et dev déclenchés par la CI, production après approbation de l'environnement GitHub `production` | Fait |
| CD-02 | Retour arrière < 5 min | `kubectl rollout undo` : 44 s en local, 106 s sur Azure par le workflow CD | Fait |
| IaC-01/02 | Réseau, cluster, stockage | Local : modules `network`, `cluster`, `storage`. Cloud : `azure-network`, `azure-vm`, disque de données | Fait |
| IaC-03 | Ansible idempotent | `playbook.yml` et `cloud.yml` : second passage avec `changed=0` | Fait |
| IaC-04 | Code versionné et modulaire | `infra/terraform/modules/` | Fait |
| IaC-05 | État distant verrouillé | MinIO avec `use_lockfile` ; Azure Storage pour le cloud | Fait |
| Cloud | Cloud public | VM Azure `Standard_B2ms` avec k3s, région Denmark East | Fait |
| Conteneurs | Image légère, non-root, sans secret | Utilisateurs `atlas` et `101` | Fait |
| Orchestration | Deployments, services, ingress, ConfigMaps, secrets | Overlays Kustomize dev, recette, prod | Fait |
| Scalabilité | HPA et sondes | HPA CPU 70 %, sondes startup, readiness, liveness | Fait |
| Monitoring | Métriques, logs, alertes | Prometheus, Grafana, Loki, Alertmanager, Mailpit | Fait |
| SLO | Disponibilité 99,5 %, latence < 300 ms, détection < 5 min | Panneau 7 jours ; p95 local de 43 à 177 ms ; détection en 83 s en local, 79 s sur Azure | Partiel : la disponibilité n'est pas démontrée sur la durée |

## 4. Architecture

GitHub exécute la CI (tests, Gitleaks, CodeQL, Trivy), puis publie les images sur GHCR. Terraform crée la plateforme et Ansible la configure. Kustomize déploie les trois environnements. Prometheus collecte les métriques, Grafana les affiche, Loki centralise les logs et Alertmanager envoie les e-mails à Mailpit.

Deux cibles partagent les mêmes manifests :

- **Local** : cluster k3d, état Terraform sur MinIO, images construites sur le poste.
- **Cloud** : VM Azure `Standard_B2ms` avec k3s, état Terraform sur Azure Storage, images GHCR. Le choix d'une VM plutôt qu'AKS limite le coût sur un crédit étudiant.

Compose local reste inchangé : front sur le port 3000, API sur 8082, Postgres sur 5434. Ollama reste sur l'hôte.

## 5. Sécurité

- Analyse statique CodeQL, recherche de secrets Gitleaks, scan Trivy des dépendances, des images et de l'IaC ; un résultat CRITICAL bloque le pipeline.
- Mots de passe générés aléatoirement, jamais commités.
- RBAC, NetworkPolicies et TLS. Le compte de déploiement cloud ne peut pas lire les Secrets.
- Choix assumé : le port 6443 de la VM est ouvert à Internet pour les runners GitHub, protégé par TLS et jeton.

## 6. Preuves

| Contrôle | Résultat | Date |
|---|---|---|
| CI de la [PR #2](https://github.com/Badr0h/atlasMaint/pull/2) : tous les jobs, dont `infra` et `images` | Verte, [run 52968200552](https://github.com/Badr0h/atlasMaint/actions/runs/52968200552) | 31/12 |
| Login technicien sur Compose, dev, recette, prod | Réussi | 31/12 |
| Ingress TLS recette, prod, Mailpit, Grafana | 200 ou redirection de connexion | 31/12 |
| Prometheus | 3 cibles API `up` | 31/12 |
| Latence p95 | dev 140 ms, prod 43 ms, recette 177 ms | 31/12 |
| Loki | Logs dev, recette, prod, monitoring | 31/12 |
| `terraform plan` (workspace recette) | Aucun changement | 31/12 |
| Ansible, second passage | `changed=0` | 31/12 |
| Alerte `ApiDown` | E-mail reçu 83 s après l'arrêt de l'API | 31/12 |
| Retour arrière recette (API) | 44 s, puis login réussi | 31/12 |
| Alertes `HighErrorRate` et `HighLatency` | E-mails reçus dans Mailpit | 30/12 |
| Terraform Azure | 10 ressources créées ; second `apply` sans changement | 31/12 |
| Ansible sur la VM, second passage | `ok=13`, `changed=0` | 31/12 |
| Recette, prod et dev sur Azure | Page d'accueil 200, `/api/health` `UP` | 31/12 |
| Monitoring sur Azure | Pods `Running`, 3 cibles API `up`, mémoire de la VM à 29 % | 31/12 |
| Compte de déploiement GitHub | Déploiement simulé accepté ; lecture des Secrets refusée | 31/12 |
| Alerte `ApiDown` sur Azure | E-mail reçu après 79 s | 31/12 |
| SonarCloud, quality gate de la PR #2 et de `main` | OK ; 21 remarques sur le code existant (9 bugs, 8 vulnérabilités, 4 défauts de maintenabilité) | 31/12 |
| CI sur `main` après fusion | Verte à la 2e tentative, [run 52975336287](https://github.com/Badr0h/atlasMaint/actions/runs/52975336287) : la 1re analyse SonarCloud n'avait pas de référence | 31/12 |
| Déploiement automatique recette et dev | Images `969b07a` et `75355cf` en service après fusion, sans intervention ([run 53038749869](https://github.com/Badr0h/atlasMaint/actions/runs/53038749869), [run 53038788196](https://github.com/Badr0h/atlasMaint/actions/runs/53038788196)) | 31/12 |
| Retour arrière de la recette sur Azure | 106 s, `969b07a` vers `08fb9b4`, santé 200 ([run 53039132875](https://github.com/Badr0h/atlasMaint/actions/runs/53039132875)) | 31/12 |
| Production sur Azure | Validation manuelle, puis image `a0816f4` en service en 75 s ([run 53039656358](https://github.com/Badr0h/atlasMaint/actions/runs/53039656358)) | 31/12 |
| Recréation locale complète | 9 pods applicatifs, monitoring, 3 environnements en santé 200, 3 cibles `up`, connexion réussie | 31/12 |
| Tests frontend | 13 sur 13 ; couverture de 5 % des lignes du frontend | 31/12 |

## 7. Captures

![Workflow CD : déploiements automatiques, retour arrière et production sur Azure.](captures/devops/cd-azure.png)

![Pipeline CI vert, run 52820737527 (30 décembre).](captures/devops/ci-github.png)

![Application Compose locale, session technicien.](captures/devops/compose.png)

![Recette Kubernetes locale, port 30081.](captures/devops/recette.png)

![Production Kubernetes locale, port 30082.](captures/devops/prod-login.png)

![Dashboard Grafana AtlasMaint SRE (30 décembre).](captures/devops/grafana.png)

![Logs de la recette dans Loki.](captures/devops/loki.png)

![Mailpit : alertes déclenchées et résolues.](captures/devops/mailpit.png)

![Mailpit : recherche HighErrorRate.](captures/devops/mailpit-higherrorrate.png)

## 8. Accès et commandes

| Surface | URL ou commande |
|---|---|
| Compose | http://localhost:3000 |
| Dev, recette, prod | http://localhost:30080, :30081, :30082 |
| Grafana | http://localhost:9100, mot de passe dans `infra/secrets/grafana-password.txt` |
| Mailpit | http://localhost:9101 |
| Plateforme locale | `./scripts/platform-up.ps1`, `./scripts/platform-down.ps1` |
| Plateforme cloud | `./scripts/cloud-up.ps1`, `./scripts/cloud-down.ps1` |
| Retour arrière | `./scripts/rollback.ps1 -Environment recette` |

Compte de démonstration : `technicien@atlasmaint.local` / `AtlasMaint2026!`.

## 9. Démonstration de soutenance

1. Montrer un run CI vert avec les jobs de tests et de scans.
2. Se connecter en recette et en production.
3. Lancer le retour arrière de la recette et vérifier que le login revient.
4. Ouvrir Grafana, Loki et Mailpit, puis nommer les trois alertes.
5. Arrêter l'API de recette (`--replicas=0`), attendre l'e-mail `ApiDown`, puis la relancer.

## 10. Limites et reste à faire

- La VM Azure est facturée tant qu'elle tourne : l'éteindre hors démonstration (`az vm deallocate`), et la rallumer avant (`az vm start`). `cloud-down.ps1` la supprime définitivement.
- Si l'adresse IP du poste change, relancer `cloud-up.ps1` pour rouvrir l'accès.
- Les remarques SonarCloud portent sur du code métier, hors périmètre de ce projet, et ne sont pas corrigées.
- L'accès public est limité à une adresse IP et utilise des certificats auto-signés. Les captures de ce rapport viennent de la plateforme locale.
- Le plan gratuit de SonarCloud n'analyse que `main` et les pull requests.
- La destruction puis la recréation de la plateforme Azure n'ont pas été rejouées.
- La disponibilité de 99,5 % demande une observation sur plusieurs jours.
- La couverture de tests du frontend est faible.
- E-mails d'alerte capturés par Mailpit et non envoyés à une vraie boîte.
