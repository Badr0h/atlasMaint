# Architecture DevOps AtlasMaint

```mermaid
flowchart LR
  dev[Developpeur] --> git[GitHub]
  git --> ci[GitHub_Actions_CI]
  ci --> ghcr[GHCR]
  ci --> scans[Gitleaks_CodeQL_Trivy_JaCoCo]
  ghcr --> recette[Namespace_recette]
  recette --> prod[Namespace_prod_validation]
  tf[Terraform] --> k3d[Cluster_k3d_ou_AKS]
  ans[Ansible] --> k3d
  k3d --> recette
  k3d --> prod
  recette --> prom[Prometheus]
  prod --> prom
  prom --> graf[Grafana]
  k3d --> loki[Loki]
  prom --> am[Alertmanager]
  am --> mail[Mailpit]
```

## Environnements

- **dev** : namespace `atlasmaint-dev` + stack Compose locale (`localhost:3000`)
- **recette** : namespace `atlasmaint-recette`, déploiement automatique
- **prod** : namespace `atlasmaint-prod`, validation manuelle GitHub Environment `production`

## Secrets

JWT et mots de passe Postgres sont des Secrets Kubernetes générés par `platform-up.ps1`. Aucun secret n'est copié dans les images.

## Réseau

NetworkPolicies : frontend → API → Postgres. Prometheus du namespace `monitoring` peut scraper `/actuator/prometheus`.

Ingress applicatif et monitoring exposent HTTP `:9080` et HTTPS `:9443` avec les secrets TLS `atlasmaint-tls`.
