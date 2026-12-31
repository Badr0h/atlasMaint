# Guide d'installation DevOps — AtlasMaint

## Prérequis

- Docker Desktop
- Git, GitHub CLI
- Terraform, k3d, kubectl, Helm (optionnel)
- Ollama sur l'hôte si l'assistant RAG doit répondre (`qwen2.5:7b`, `bge-m3`)

## Application locale (inchangée)

```powershell
docker compose up -d --build
```

- Front : http://localhost:3000
- API : http://localhost:8082
- Postgres : localhost:5434

## Plateforme Kubernetes (une commande)

```powershell
./scripts/platform-up.ps1
```

Cette commande :

1. démarre MinIO S3 (état Terraform distant verrouillé et persistant)
2. applique Terraform (réseau Docker + cluster k3d)
3. vérifie la configuration Ansible
4. construit les images, crée secrets/TLS, déploie dev / recette / prod
5. déploie Prometheus, Grafana, Loki, Alertmanager, Mailpit

Accès :

| Surface | URL |
|---------|-----|
| Dev | http://localhost:30080 |
| Recette | http://localhost:30081 |
| Prod | http://localhost:30082 |
| Ingress HTTP | http://localhost:9080 avec Host `recette.atlasmaint.local` |
| Ingress HTTPS | https://localhost:9443 avec Host `recette.atlasmaint.local` |
| Grafana | http://localhost:9100 ou Ingress `grafana.atlasmaint.local` |
| Mailpit | http://localhost:9101 ou Ingress `mailpit.atlasmaint.local` |

Si `kubectl` ne joint pas `127.0.0.1`, `scripts/kube-context.ps1` bascule l'API k3d vers une adresse hôte joignable. Le port API k3d change après chaque recreate ; le script le relit dans le kubeconfig.

Destruction complète de la plateforme (Compose non touché) :

```powershell
./scripts/platform-down.ps1
```

## Cloud Azure (optionnel)

```powershell
cd infra/terraform/azure
terraform init
terraform plan -var-file=terraform.tfvars.example
```

L'apply AKS et le `terraform plan` Azure nécessitent `az login`. Sans compte Azure authentifié, le cluster de démonstration est k3d, provisionné par le même dépôt IaC.

## Rollback

```powershell
./scripts/rollback.ps1 -Environment prod
```
