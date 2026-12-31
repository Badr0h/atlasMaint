# Guide d'installation DevOps — AtlasMaint

## Prérequis

- Docker Desktop, Git (avec Git Bash), GitHub CLI
- Terraform, k3d, kubectl
- Cloud : Azure CLI et un abonnement Azure
- Ollama sur l'hôte si l'assistant RAG doit répondre (`qwen2.5:7b`, `bge-m3`)

## Application locale (inchangée)

```powershell
docker compose up -d --build
```

Front http://localhost:3000, API http://localhost:8082, Postgres localhost:5434.

## Plateforme Kubernetes locale

```powershell
./scripts/platform-up.ps1
```

La commande démarre MinIO (état Terraform), applique Terraform, lance Ansible, construit les images, crée les secrets et certificats, puis déploie dev, recette, prod et le monitoring.

| Surface | URL |
|---------|-----|
| Dev / Recette / Prod | http://localhost:30080, :30081, :30082 |
| Ingress | http://localhost:9080 ou https://localhost:9443 avec Host `recette.atlasmaint.local` |
| Grafana | http://localhost:9100 (utilisateur `admin`, mot de passe dans `infra/secrets/grafana-password.txt`) |
| Mailpit | http://localhost:9101 |

Destruction puis recréation en une commande (Compose n'est pas touché, les données du cluster sont perdues) :

```powershell
./scripts/rebuild.ps1
```

Destruction seule : `./scripts/platform-down.ps1`.

## Plateforme cloud Azure

La VM est payante tant qu'elle existe (environ 2,5 $ par jour en `Standard_B2ms`, à confirmer sur le portail).

```powershell
az login
./scripts/cloud-up.ps1
./scripts/cloud-publish.ps1
```

1. `cloud-up.ps1` : état distant Azure Storage, Terraform (réseau, VM, disque), Ansible (k3s), secrets, puis les trois environnements avec les images GHCR des branches `develop`, `recette` et `main`.
2. `cloud-publish.ps1` : enregistre le secret `KUBE_CONFIG` et active le déploiement continu.

Les adresses affichées à la fin sont de la forme `https://recette.<IP>.nip.io`. L'accès est limité à l'adresse IP du poste au moment de l'exécution ; relancer `cloud-up.ps1` si elle change.

Éteindre sans rien perdre, puis rallumer (seuls les disques et l'IP restent facturés quand la VM est éteinte) :

```powershell
az vm deallocate -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm
az vm start -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm
```

La région par défaut est `denmarkeast` : avec l'abonnement étudiant, la taille `Standard_B2ms` n'était pas proposée à `francecentral`.

Destruction puis recréation en une commande, sans question (nouvelle adresse IP publique, données perdues) :

```powershell
./scripts/rebuild.ps1 -Target azure
```

Destruction seule (demande une confirmation) : `./scripts/cloud-down.ps1`.

Dans le cloud, Traefik redirige HTTP vers HTTPS (`infra/ansible/traefik-redirect.yaml`).

## SonarCloud

1. Importer le dépôt dans SonarCloud et désactiver « Automatic Analysis ».
2. Créer un jeton, puis `gh secret set SONAR_TOKEN --repo Badr0h/atlasMaint`.

Sans ce secret, le job `quality` affiche un avertissement et n'analyse rien.
