# Rapport projet DevOps individuel — AtlasMaint

**EMSI · Décembre 2026**  
**Étudiant :** Badreddine Oussaih  
**Dépôt :** https://github.com/Badr0h/atlasMaint

## 1. Objectif

Industrialiser AtlasMaint (GMAO data center déjà livrée) : CI/CD, IaC, Kubernetes, monitoring et DevSecOps, sans modifier le métier.

## 2. Couverture du cahier des charges

| Exigence | Réalisation |
|----------|-------------|
| CI-01 | Workflow `CI` sur push et pull request |
| CI-02 | `mvn verify` + JaCoCo, lint/build frontend |
| CI-03 | SonarCloud si `SONAR_TOKEN`, sinon quality gate JaCoCo (seuil 40 %) |
| CI-04 | Images GHCR versionnées (`sha`, branche) |
| CD-01 | Recette auto, production via Environment GitHub `production` |
| CD-02 | `scripts/rollback.ps1` (`kubectl rollout undo`) |
| IaC-01/02 | Terraform : réseau, cluster, stockage S3 MinIO ; module Azure AKS |
| IaC-03 | Playbook Ansible idempotent |
| IaC-04/05 | Modules réutilisables, backend S3 MinIO verrouillé |
| Cloud | Kubernetes k3d (démo) + Terraform AKS |
| Monitoring | Prometheus, Grafana, Loki, Alertmanager, 3 alertes |
| Sécurité | Gitleaks, CodeQL SAST, Trivy, secrets K8s, non-root, RBAC, NetworkPolicies, TLS |

## 3. Choix techniques

GitHub Actions plutôt que Jenkins : déjà présent sur le dépôt. Loki plutôt qu'ELK : plus léger sur 8 Go RAM. k3d plutôt qu'un AKS payant par défaut : cluster Kubernetes réel, recréable en une commande, module Azure fourni pour le cloud public.

## 4. Preuves

1. `mvn -B verify` : 47 tests, 0 échec, JaCoCo ≥ 40 % ; lint/build frontend OK ; CI GitHub verte sur `main` / `develop` / `recette` (run 52668346886, jobs SAST CodeQL inclus)
2. Compose : `http://localhost:3000`, login technicien OK, `/api/health` 200
3. Kubernetes : login recette `http://localhost:30081` et prod `http://localhost:30082` OK ; TLS Ingress recette/prod 200
4. Recréation : `scripts/platform-down.ps1` puis `scripts/platform-up.ps1` ; Grafana `http://localhost:9100`, Mailpit `http://localhost:9101`
5. Rollback recette en 102 s puis login 200
6. Alertes firing + e-mails Mailpit : `ApiDown`, `HighErrorRate`, `HighLatency`
7. Loki : labels namespace `atlasmaint-dev|recette|prod` après recreate
8. Module Azure AKS livré ; `terraform plan` exige `az login` (aucun compte Azure authentifié sur ce PC)

## 4.1 Preuves attendues en soutenance

1. Pipeline GitHub vert : https://github.com/Badr0h/atlasMaint/actions/runs/52668346886
2. `./scripts/platform-up.ps1` puis accès recette et prod
3. Rollback d'un déploiement
4. Grafana + déclenchement d'au moins 3 alertes
5. `./scripts/platform-down.ps1` puis recreate

## 5. Limites

- Ollama reste sur l'hôte (GPU). Les pods joignent `host.k3d.internal:11434`.
- Sans `KUBE_CONFIG` GitHub, le CD cloud publie les images et le déploiement cluster se fait par les scripts locaux.
- L'apply Azure n'est lancé que si un compte Azure est authentifié.
