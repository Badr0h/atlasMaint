# Architecture DevOps AtlasMaint

```mermaid
flowchart LR
  dev[Developpeur] --> git[GitHub]
  git --> ci[CI : tests, scans, images]
  ci --> ghcr[GHCR]
  ci --> cd[CD]
  ghcr --> cloud[VM Azure : k3s]
  cd --> cloud
  tf[Terraform] --> cloud
  ans[Ansible] --> cloud
  tf --> local[Cluster local k3d]
  ans --> local
  cloud --> mon[Prometheus, Grafana, Loki, Alertmanager]
  local --> mon
  mon --> mail[Mailpit]
  mon -. alertes-to-backlog .-> issues[Issues GitHub : backlog]
  issues -.-> dev
```

Deux plateformes partagent les mêmes manifests Kubernetes (`k8s/base` et `k8s/overlays`) :

| | Locale | Cloud |
|---|--------|-------|
| Cluster | k3d (1 serveur, 1 agent) | k3s sur une VM Azure `Standard_B2ms` |
| Images | construites sur le poste | GHCR, taguées par le SHA du commit |
| État Terraform | MinIO (S3), verrou `use_lockfile` | Azure Storage, verrou par bail de blob |
| Déploiement | `scripts/platform-up.ps1` | `scripts/cloud-up.ps1`, puis GitHub Actions |

## Environnements

| Branche | Namespace | Déploiement cloud |
|---------|-----------|-------------------|
| `develop` | `atlasmaint-dev` | automatique |
| `recette` | `atlasmaint-recette` | automatique |
| `main` | `atlasmaint-prod` | après validation de l'environnement GitHub `production` |

Le CD ne s'exécute que si la variable de dépôt `CLOUD_DEPLOY` vaut `true`.

## Workflows

| Workflow | Déclenchement | Rôle |
|----------|---------------|------|
| `ci.yml` | push et pull request | secrets, tests, qualité, analyse de sécurité, images |
| `cd.yml` | CI verte sur `develop`, `recette`, `main` | déploiement |
| `rollback.yml` | manuel | retour à la version précédente |

## Secrets

- JWT, mots de passe Postgres, Grafana et MinIO : générés aléatoirement, jamais commités. Ils sont dans des Secrets Kubernetes ou dans `infra/secrets/` (ignoré par Git).
- GitHub Actions reçoit un kubeconfig limité (`k8s/cloud/rbac/deployer.yaml`) : trois namespaces, aucune lecture des Secrets.
- Aucun secret n'est copié dans les images.

## Réseau

- NetworkPolicies : frontend → API → Postgres. Le namespace `monitoring` peut joindre l'API (métriques).
- Ingress Traefik avec certificats auto-signés. Dans le cloud, HTTP est redirigé vers HTTPS.
- Le trafic entre pods, à l'intérieur du cluster, n'est pas chiffré.
- Cloud : SSH et HTTP(S) ouverts à la seule adresse IP de l'administrateur. Le port 6443 est ouvert à Internet pour les runners GitHub, protégé par TLS et jeton.
