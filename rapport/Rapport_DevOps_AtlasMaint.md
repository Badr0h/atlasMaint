# Rapport projet DevOps individuel — AtlasMaint

**EMSI · Décembre 2026**  
**Étudiant :** Badreddine Oussaih  
**Formateur :** Said WAHID  
**Dépôt :** https://github.com/Badr0h/atlasMaint  
**Cahier des charges :** `Projet_DevOps_Individuel_EMSI.pdf`  
**Livrable PDF :** [`Rapport_DevOps_AtlasMaint.pdf`](Rapport_DevOps_AtlasMaint.pdf)

## 1. Objet

Industrialiser AtlasMaint, GMAO de data center déjà livrée, sans ajouter de fonction métier : CI/CD, Infrastructure as Code, Kubernetes, monitoring et DevSecOps.

Vérification live du **30 décembre 2026, 20:35–20:40 UTC**.

## 2. Fiche d’évaluation du cahier des charges

Tableau de la page 22 du CDC.

| Livrable | Critère d’acceptation | État | Preuve |
|----------|----------------------|------|--------|
| Dépôt Git structuré | Branches protégées, README, historique de commits clair | Fait | `main` et `recette` : PR + 1 revue + checks CI. README section DevOps. Commits `docs`, `fix(ops)`, `fix(sec)`, `fix(ci)`. |
| Pipeline CI/CD | Exécution automatique, tests et scans réussis | Fait | Workflow `CI` sur push et pull request. Dernier run vert complet : [52820737527](https://github.com/Badr0h/atlasMaint/actions/runs/52820737527). |
| Code d’infrastructure | Recréation complète en une commande | Fait | `./scripts/platform-up.ps1` et `./scripts/platform-down.ps1`. Terraform + Ansible + k3d. |
| Application déployée | Recette et production accessibles, rollback démontré | Fait | Recette `:30081`, prod `:30082`, logins 200. Rollback recette déjà mesuré en 102 s. |
| Tableaux de bord et alertes | Indicateurs visibles, au moins 3 alertes testées | Fait | Grafana `AtlasMaint SRE` à 100 %. Mailpit : `ApiDown`, `HighErrorRate`, `HighLatency`. |
| Documentation et rapport | Guide, architecture, rapport final | Fait | `docs/devops/*` + ce rapport + PDF. |

Pondération CDC : pipeline et IaC 35 % · cloud et monitoring 30 % · sécurité 10 % · documentation 10 % · soutenance 15 %.

## 3. Couverture exigence par exigence

| ID | Exigence | Réalisation |
|----|----------|-------------|
| CI-01 | Déclenchement push / merge request | `.github/workflows/ci.yml` sur `main`, `develop`, `recette` et `pull_request` |
| CI-02 | Compilation, tests, couverture | `mvn -B verify` + JaCoCo, seuil 40 % ; lint et build frontend |
| CI-03 | Qualité de code | SonarCloud si `SONAR_TOKEN`, sinon quality gate JaCoCo + lint/build |
| CI-04 | Image Docker versionnée | GHCR `ghcr.io/badr0h/atlasmaint-api` et `atlasmaint-frontend`, tags `sha` et branche |
| CD-01 | Recette auto, prod manuelle | Environment GitHub `recette` puis `production` avec revue |
| CD-02 | Rollback < 5 min | `scripts/rollback.ps1` (`kubectl rollout undo`) |
| IaC-01/02 | Terraform réseau, cluster, stockage | Modules `network`, `cluster`, `storage` ; module Azure AKS |
| IaC-03 | Ansible idempotent | `infra/ansible/playbook.yml` |
| IaC-04/05 | Modules, état distant verrouillé | Backend S3 MinIO, `use_lockfile` |
| Cloud | Kubernetes | Cluster k3d de démonstration + Terraform AKS |
| Conteneurs | Image légère, non-root, sans secret | API user `atlas` uid 100, frontend user `101` |
| Orchestration | Deployments, services, ingress, ConfigMaps, secrets | Overlays Kustomize `dev` / `recette` / `prod` |
| HPA / probes | Scalabilité et sondes | HPA CPU 70 %, readiness/liveness/startup |
| 3 environnements | Isolation | Namespaces `atlasmaint-dev`, `atlasmaint-recette`, `atlasmaint-prod` |
| Monitoring | Prometheus, Grafana, Loki, alertes e-mail | Stack `k8s/monitoring`, Mailpit |
| Sécurité | SAST, secrets, Trivy, RBAC, NetworkPolicies, TLS | Gitleaks, CodeQL, Trivy CRITICAL bloquant |

## 4. Architecture

GitHub → CI (tests, JaCoCo, Gitleaks, CodeQL, Trivy) → images GHCR.  
Terraform provisionne MinIO (état), le réseau Docker et le cluster k3d. Ansible vérifie metrics-server, Traefik et le namespace `monitoring`.  
Kustomize déploie les trois environnements. Prometheus scrape les API. Grafana affiche le dashboard SRE. Loki centralise les logs. Alertmanager envoie les alertes vers Mailpit.

Compose local reste inchangé : front `http://localhost:3000`, API `http://localhost:8082`, Postgres `localhost:5434`. Ollama reste sur l’hôte.

## 5. Choix techniques

GitHub Actions : CI déjà présente sur le dépôt. Loki : pile de logs légère. k3d : cluster Kubernetes réel, recréable en une commande. Le module Azure AKS est fourni pour le cloud public dès qu’un compte Azure est authentifié.

## 6. Preuves relevées le 30 décembre 2026

1. CI GitHub verte, jobs `secrets`, `backend`, `frontend`, `sast`, `dependency-scan`, `quality`, `images` : run 52820737527, 15 min 24 s.
2. Compose `http://localhost:3000` : login technicien OK, `/api/health` 200.
3. Kubernetes : login dev `:30080`, recette `:30081` et prod `:30082` OK. Ingress HTTP 9080 et TLS 9443 : recette, prod, Grafana, Mailpit = 200.
4. 2 nœuds Ready. Pods métier et monitoring Running. 15 NetworkPolicies. 3 HPA. Secrets TLS dans les 4 namespaces. API uid 100, frontend uid 101.
5. Prometheus : 3 cibles API `up`. Disponibilité moyenne 100 %. p95 recette ~107 ms au moment du contrôle.
6. Grafana dashboard `AtlasMaint SRE` : disponibilité, latence, CPU, mémoire.
7. Loki : 507 lignes recette sur 1 h, namespaces `atlasmaint-dev|recette|prod`.
8. Mailpit : 13 messages. Recherche `HighErrorRate` : 3 messages. Sujets `ApiDown` et `HighLatency` visibles. Les 3 règles sont `inactive` après restauration.
9. Terraform workspace `recette` : `module.network`, `module.storage`, `module.cluster`.
10. Rollback recette mesuré précédemment en 102 s, puis login 200.
11. Recréation déjà démontrée par `platform-down.ps1` puis `platform-up.ps1` sans toucher Compose.

Captures : `rapport/captures/devops/`.

## 7. Démonstration de soutenance

1. Montrer le pipeline vert GitHub.
2. `./scripts/platform-up.ps1` puis ouvrir recette et prod, se connecter `technicien@atlasmaint.local` / `AtlasMaint2026!`.
3. `./scripts/rollback.ps1 -Environment recette`.
4. Grafana `:9100` (`admin` / `atlasmaint`) et Mailpit `:9101`.
5. Déclencher `ApiDown` : `kubectl -n atlasmaint-recette scale deployment/api --replicas=0`, attendre l’e-mail, puis `--replicas=1`.

## 8. Limites honnêtes

- Ollama reste sur l’hôte (GPU). Les pods joignent `host.k3d.internal:11434`.
- Sans `KUBE_CONFIG`, GitHub CD publie la validation d’environment et le déploiement réel se fait par les scripts locaux, car le runner GitHub ne joint pas le k3d de cette machine.
- L’apply Azure AKS exige `az login`. Sans compte Azure authentifié, le cluster de démonstration est k3d.
- `SONAR_TOKEN` n’est pas configuré : la quality gate utilisée est JaCoCo + lint/build, conformément à « SonarQube ou équivalent ».
- La PR [#1](https://github.com/Badr0h/atlasMaint/pull/1) porte les derniers correctifs monitoring/TLS/CI. `main` et `recette` exigent une revue avant merge.
- `develop` n’est pas protégée. `main` et `recette` le sont.
- Le run CI [52823535100](https://github.com/Badr0h/atlasMaint/actions/runs/52823535100) est resté `queued` pendant une dégradation GitHub Actions du 30 décembre 2026. Le dernier run complet vert reste 52820737527.
