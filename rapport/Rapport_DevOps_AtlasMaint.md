# Rapport DevOps — AtlasMaint

EMSI · Projet DevOps individuel · Décembre 2026
Étudiant : Badreddine Oussaih
Formateur : Said WAHID
Dépôt : https://github.com/Badr0h/atlasMaint
Dernière vérification : 1er janvier 2027

## 1. Objet

Industrialiser AtlasMaint, une GMAO de data center déjà livrée, sans ajouter de fonction métier : CI/CD, Infrastructure as Code, Kubernetes, monitoring et DevSecOps.

Ce rapport distingue trois états : **Fait** (exécuté et vérifié), **Partiel**, et **Préparé** (code écrit mais jamais exécuté sur la cible).

## 2. Fiche d'évaluation

| Livrable | Critère d'acceptation | État | Preuve ou manque |
|---|---|---|---|
| Dépôt Git structuré | Branches protégées, README, historique clair | Fait | `main`, `recette`, `develop` : pull request, 1 revue et 9 contrôles obligatoires |
| Pipeline CI/CD | Exécution automatique, tests et scans réussis | Fait | CI verte ; recette et dev déployés automatiquement sur Azure ; production après validation manuelle |
| Code d'infrastructure | Recréation complète en une commande | Fait | `rebuild.ps1` détruit puis recrée la plateforme : 11 min 08 s en local, 16 min 06 s sur Azure |
| Application déployée | Recette et production accessibles, rollback démontré | Fait | Recette et production en ligne sur Azure ; retour arrière de la recette en 32 s par le workflow `Rollback` |
| Tableaux de bord et alertes | Indicateurs visibles, 3 alertes testées | Fait | Grafana à 12 panneaux ; 3 alertes reçues par e-mail |
| Documentation et rapport | Guide, architecture, rapport final | Fait | `docs/devops/`, schéma ci-dessous et ce rapport |

Pondération : pipeline et IaC 35 %, cloud et monitoring 30 %, sécurité 10 %, documentation 10 %, soutenance 15 %.

## 3. Exigences

| ID | Exigence | Réalisation | État |
|---|---|---|---|
| CI-01 | Déclenchement push et pull request | `ci.yml` sur toutes les branches | Fait |
| CI-02 | Compilation, tests, couverture | Maven + JaCoCo (seuil 40 %), Vitest (13 tests), lint et build | Fait |
| CI-03 | Qualité de code | SonarCloud sur les pull requests et `main`, avec attente du quality gate | Fait |
| CI-04 | Image Docker versionnée | GHCR, tags SHA et branche, publiées après le scan Trivy | Fait |
| CD-01 | Recette automatique, production manuelle | `cd.yml` : recette et dev déclenchés par la CI, production après approbation de l'environnement GitHub `production` | Fait |
| CD-02 | Retour arrière < 5 min | `rollback.yml` (`kubectl rollout undo`) : 32 s sur Azure, 42 s pour le run complet | Fait |
| IaC-01/02 | Réseau, cluster, stockage | Local : modules `network`, `cluster`, `storage`. Cloud : `azure-network`, `azure-vm`, disque de données | Fait |
| IaC-03 | Ansible idempotent | `playbook.yml` et `cloud.yml` : second passage avec `changed=0` | Fait |
| IaC-04 | Code versionné et modulaire | `infra/terraform/modules/` | Fait |
| IaC-05 | État distant verrouillé | MinIO avec `use_lockfile` ; Azure Storage pour le cloud | Fait |
| Cloud | Cloud public | VM Azure `Standard_B2ms` avec k3s, région Denmark East | Fait |
| Conteneurs | Image légère, non-root, sans secret | Utilisateurs `atlas` et `101` | Fait |
| Orchestration | Deployments, services, ingress, ConfigMaps, secrets | Overlays Kustomize dev, recette, prod | Fait |
| Scalabilité | HPA et sondes | HPA CPU 70 %, sondes startup, readiness, liveness | Fait |
| Isolation | Dev, recette, production isolés | Un namespace par environnement, NetworkPolicies | Fait |
| Monitoring | CPU, mémoire, latence, erreurs ; logs ; alertes par e-mail | Prometheus, Grafana, Loki, Alertmanager (6 règles), Mailpit | Fait |
| Sécurité : code | SAST et détection de secrets, échec si faille critique | CodeQL (le job échoue sur une alerte critique), SonarCloud, Gitleaks | Fait |
| Sécurité : build | Scan des dépendances et des images, échec si faille critique | Trivy | Fait |
| Sécurité : déploiement | Secrets hors du code | Secrets Kubernetes générés par les scripts | Fait |
| Sécurité : exécution | Moindre privilège, RBAC, politiques réseau, TLS | Non-root, RBAC, NetworkPolicies, HTTPS imposé sur Azure | Partiel : trafic entre pods non chiffré |
| Boucle de retour | Les alertes alimentent le backlog | `alerts-to-backlog.ps1` crée une issue GitHub par alerte | Fait |
| SLO | Disponibilité 99,5 %, latence < 300 ms, détection < 5 min | Panneaux Grafana ; p95 de 13 à 34 ms sur Azure et de 43 à 177 ms en local ; détection de 93 à 160 s | Partiel : la disponibilité n'est pas démontrée sur la durée |

## 4. Architecture

![Schéma d'architecture : de `git push` à la supervision, avec la boucle de retour.](captures/devops/architecture.png)

Trois workflows GitHub Actions se partagent le travail. Le cahier des charges n'impose pas leur nombre.

| Workflow | Déclenchement | Rôle |
|---|---|---|
| CI (`ci.yml`) | chaque push et pull request | secrets, tests, couverture, qualité, sécurité, construction et publication des images |
| CD (`cd.yml`) | CI verte sur `develop`, `recette` ou `main` | déploiement ; la production attend une approbation |
| Rollback (`rollback.yml`) | à la demande | retour à la version précédente d'un environnement |

Deux cibles partagent les mêmes manifests :

- **Local** : cluster k3d, état Terraform sur MinIO, images construites sur le poste.
- **Cloud** : VM Azure `Standard_B2ms` avec k3s, état Terraform sur Azure Storage, images GHCR. Le choix d'une VM plutôt qu'AKS limite le coût sur un crédit étudiant.

Compose local reste inchangé : front sur le port 3000, API sur 8082, Postgres sur 5434. Ollama reste sur l'hôte.

## 5. Sécurité

- Analyse statique CodeQL, recherche de secrets Gitleaks, scan Trivy des dépendances, des images et de l'IaC ; un résultat critique, de CodeQL ou de Trivy, fait échouer le pipeline.
- Mots de passe générés aléatoirement, jamais commités.
- RBAC : le compte de l'application ne peut ni lire les Secrets ni supprimer de déploiement ; le compte de déploiement cloud ne peut pas lire les Secrets.
- NetworkPolicies : tout est interdit par défaut, seul le chemin interface, API, base est ouvert.
- TLS sur l'Ingress ; sur Azure, HTTP est redirigé vers HTTPS.
- Alerte CodeQL corrigée : les messages d'erreur internes ne sont plus renvoyés au client.
- Alerte CodeQL conservée (« CSRF désactivé ») : l'API n'utilise aucun cookie, le jeton est envoyé dans l'en-tête `Authorization`, ce qui exclut l'attaque CSRF.
- Choix assumé : le port 6443 de la VM est ouvert à Internet pour les runners GitHub, protégé par TLS et jeton.

## 6. Preuves

| Contrôle | Résultat | Date |
|---|---|---|
| CI de la [PR #2](https://github.com/Badr0h/atlasMaint/pull/2) : tous les jobs, dont `infra` et `images` | Verte, [run 52968200552](https://github.com/Badr0h/atlasMaint/actions/runs/52968200552) | 31/12 |
| CI de la [PR #6](https://github.com/Badr0h/atlasMaint/pull/6), avec les 9 contrôles obligatoires | Verte, aucune alerte CodeQL nouvelle | 31/12 |
| CI sur `main` après la PR #6 | Verte à la 2e tentative, [run 53054642591](https://github.com/Badr0h/atlasMaint/actions/runs/53054642591) : Maven Central avait refusé les téléchargements (erreur 429) | 31/12 |
| SonarCloud, quality gate de la PR #2 et de `main` | OK ; 21 remarques sur le code existant (9 bugs, 8 vulnérabilités, 4 défauts de maintenabilité) | 31/12 |
| Échec du pipeline sur faille critique CodeQL | Contrôle du job `sast` exécuté en local : aucune alerte critique, réussite ; seuil abaissé à « high », l'alerte existante est trouvée et le contrôle échoue | 01/01 |
| Tests frontend | 13 sur 13 ; couverture de 5 % des lignes du frontend | 31/12 |
| Recréation locale par `rebuild.ps1 -Target local` | 11 min 08 s ; dev, recette et production en santé 200 | 31/12 |
| Login technicien sur Compose, dev, recette, prod | Réussi | 31/12 |
| Ingress TLS recette, prod, Mailpit, Grafana | 200 ou redirection de connexion | 31/12 |
| Utilisateurs des conteneurs | API `uid 100`, interface `uid 101`, Mailpit `uid 1000` : aucun en root | 31/12 |
| NetworkPolicies | Depuis un autre namespace, API et base de la recette injoignables ; base injoignable depuis `monitoring` | 31/12 |
| RBAC | Compte de l'application : lecture des Secrets et suppression des déploiements refusées | 31/12 |
| Prometheus | 3 cibles API et 2 cibles kubelet `up`, 6 règles d'alerte saines | 31/12 |
| Latence p95 | dev 140 ms, prod 43 ms, recette 177 ms | 31/12 |
| Loki | Logs dev, recette, prod, monitoring | 31/12 |
| HPA sous charge (recette) | CPU jusqu'à 298 % pour un seuil de 70 % : passage de 1 à 2 pods API prêts | 31/12 |
| Alerte `ApiDown` (API de dev arrêtée) | E-mail reçu après 99 s | 31/12 |
| Alerte `HighLatency` (table de la base de dev verrouillée) | E-mail reçu après 155 s | 31/12 |
| Alerte `HighErrorRate` (table de la base de dev renommée) | E-mail reçu après 160 s, puis service rétabli | 31/12 |
| Boucle de retour | [Issue #7](https://github.com/Badr0h/atlasMaint/issues/7) créée à partir de l'alerte, sans doublon au second passage, fermée après le test | 31/12 |
| `terraform plan` (workspace recette) | Aucun changement | 31/12 |
| Ansible, second passage | `changed=0` | 31/12 |
| Terraform Azure | 10 ressources créées ; second `apply` sans changement | 31/12 |
| Ansible sur la VM, second passage | `ok=13`, `changed=0` | 31/12 |
| Compte de déploiement GitHub | Déploiement simulé accepté ; lecture des Secrets refusée | 31/12 |
| Alerte `ApiDown` sur Azure | E-mail reçu après 79 s | 31/12 |
| Déploiement automatique recette et dev | Images `969b07a` et `75355cf` en service après fusion, sans intervention ([run 53038749869](https://github.com/Badr0h/atlasMaint/actions/runs/53038749869), [run 53038788196](https://github.com/Badr0h/atlasMaint/actions/runs/53038788196)) | 31/12 |
| Production sur Azure | Validation manuelle, puis image `a0816f4` en service en 75 s ([run 53039656358](https://github.com/Badr0h/atlasMaint/actions/runs/53039656358)) | 31/12 |
| Recréation Azure par `rebuild.ps1 -Target azure` | 10 ressources détruites puis 10 créées, k3s, trois environnements et monitoring en 16 min 06 s, sans intervention | 01/01 |
| Après la recréation Azure | Dev, recette et production : page 200, santé `UP`, connexion réussie, HTTP redirigé vers HTTPS (301) | 01/01 |
| Supervision sur la plateforme recréée | 3 cibles API et la cible kubelet `up`, 6 règles saines ; p95 de 13 à 34 ms | 01/01 |
| Alerte `ApiDown` sur la plateforme recréée | Nouvel e-mail reçu 93 s après l'arrêt de l'API de dev | 01/01 |
| CI de la [PR #8](https://github.com/Badr0h/atlasMaint/pull/8) | 20 contrôles verts avant fusion | 01/01 |
| Déploiement automatique après mise à jour des branches | Recette en `7f6b6d0` et dev en `b911a07` sans intervention ([run 53062866705](https://github.com/Badr0h/atlasMaint/actions/runs/53062866705), [run 53062794728](https://github.com/Badr0h/atlasMaint/actions/runs/53062794728)) | 01/01 |
| Retour arrière de la recette par le workflow `Rollback` | `7f6b6d0` vers `969b07a` en 32 s, santé 200 et connexion réussie ([run 53063062029](https://github.com/Badr0h/atlasMaint/actions/runs/53063062029)), puis redéploiement | 01/01 |

## 7. Captures

![GitHub Actions : les trois workflows CI, CD et Rollback.](captures/devops/actions-github.png)

![Workflow Rollback sur la recette Azure : succès en 42 s.](captures/devops/rollback-github.png)

![Workflow CD : déploiements automatiques et production sur Azure (31 décembre).](captures/devops/cd-azure.png)

![Grafana sur la plateforme Azure recréée. La disponibilité sur 7 jours est basse car l'historique n'a que quelques minutes et l'API de dev a été arrêtée volontairement.](captures/devops/grafana-azure.png)

![Logs de la recette dans Loki.](captures/devops/loki.png)

![Mailpit : alertes déclenchées et résolues.](captures/devops/mailpit.png)

![Application Compose locale, session technicien.](captures/devops/compose.png)

![Recette Kubernetes locale, port 30081.](captures/devops/recette.png)

![Production Kubernetes locale, port 30082.](captures/devops/prod-login.png)

## 8. Accès et commandes

| Surface | URL ou commande |
|---|---|
| Compose | http://localhost:3000 |
| Dev, recette, prod (local) | http://localhost:30080, :30081, :30082 |
| Grafana (local) | http://localhost:9100, mot de passe dans `infra/secrets/grafana-password.txt` |
| Mailpit (local) | http://localhost:9101 |
| Tout détruire puis recréer | `./scripts/rebuild.ps1` (local), `./scripts/rebuild.ps1 -Target azure` (cloud) |
| Plateforme locale | `./scripts/platform-up.ps1`, `./scripts/platform-down.ps1` |
| Plateforme cloud | `./scripts/cloud-up.ps1 -PublishToGitHub`, `./scripts/cloud-down.ps1` |
| Retour arrière | GitHub, Actions, workflow `Rollback` ; en local `./scripts/rollback.ps1 -Environment recette` |
| Test de montée en charge | `./scripts/load-test.ps1` |
| Alertes vers le backlog | `./scripts/alerts-to-backlog.ps1` |

Compte de démonstration : `technicien@atlasmaint.local` / `AtlasMaint2026!`.

## 9. Démonstration de soutenance

1. Montrer un run CI vert avec les jobs de tests et de scans.
2. Se connecter en recette et en production.
3. Lancer le workflow `Rollback` sur la recette et vérifier que le login revient.
4. Ouvrir Grafana, Loki et Mailpit, puis nommer les trois alertes testées.
5. Arrêter l'API de recette (`--replicas=0`), attendre l'e-mail `ApiDown`, créer l'issue, puis relancer l'API.
6. Lancer le test de charge et montrer le second pod ajouté par le HPA.

## 10. Limites

- Une seule VM : pas de haute disponibilité.
- La VM Azure est facturée tant qu'elle tourne : l'éteindre hors démonstration (`az vm deallocate`), et la rallumer avant (`az vm start`). `cloud-down.ps1` la supprime définitivement.
- Si l'adresse IP du poste change, relancer `cloud-up.ps1` pour rouvrir l'accès.
- L'accès public est limité à une adresse IP et utilise des certificats auto-signés.
- Le trafic entre les pods n'est pas chiffré.
- Une recréation efface les bases de données : il n'y a pas de sauvegarde automatique.
- La disponibilité de 99,5 % demande une observation sur plusieurs jours.
- La couverture de tests du frontend est faible.
- Les e-mails d'alerte sont capturés par Mailpit et non envoyés à une vraie boîte.
- Les remarques SonarCloud portent sur du code métier, hors périmètre de ce projet, et ne sont pas corrigées. Le plan gratuit n'analyse que `main` et les pull requests.
