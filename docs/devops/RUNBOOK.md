# Runbook AtlasMaint

## Santé

```powershell
kubectl -n atlasmaint-recette get pods
kubectl -n atlasmaint-prod get pods
kubectl -n monitoring get pods
```

## Retour arrière (objectif < 5 min)

Plateforme locale :

```powershell
./scripts/rollback.ps1 -Environment recette
```

Cloud : GitHub → Actions → CD → *Run workflow*, action `rollback`, puis choisir l'environnement.

Un déploiement cloud dont les pods ne démarrent pas est annulé automatiquement.

## Alertes

| Alerte | Condition | Premier réflexe |
|--------|-----------|-----------------|
| `ApiDown` | `up == 0` pendant 1 min | `kubectl -n <ns> get pods`, puis `logs deployment/api` |
| `HighErrorRate` | 5xx > 5 % pendant 2 min | logs API dans Grafana / Loki, retour arrière si la version est récente |
| `HighLatency` | p95 > 300 ms pendant 2 min | CPU et mémoire dans Grafana, `kubectl -n <ns> get hpa` |

Notifications : Alertmanager → Mailpit (local : http://localhost:9101 ; cloud : `kubectl -n monitoring port-forward svc/mailpit 8025`).

Test volontaire :

```powershell
kubectl -n atlasmaint-recette scale deployment/api --replicas=0
# attendre l'e-mail ApiDown, puis
kubectl -n atlasmaint-recette scale deployment/api --replicas=1
```

## Arrêt et reprise du cloud

1. Arrêter : `gh variable set CLOUD_DEPLOY --body false --repo Badr0h/atlasMaint`, puis `az vm deallocate -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm`.
2. Reprendre : `az vm start …`, puis remettre `CLOUD_DEPLOY` à `true`.
3. Si l'IP du poste a changé : `./scripts/cloud-up.ps1` puis `./scripts/cloud-publish.ps1`.

## Dépannage

- Verrou Terraform resté posé après une coupure : vérifier qu'aucun Terraform ne tourne, puis `terraform force-unlock <ID affiché>` dans le dossier concerné.
- Images absentes du cluster local (`ImagePullBackOff`) : relancer `./scripts/platform-up.ps1`, qui les importe dans chaque nœud et échoue si l'import échoue.
- Port 8082 refusé par Docker : Windows l'a réservé ; `netsh interface ipv4 show excludedportrange protocol=tcp` le confirme.

## SonarCloud

Une première analyse d'une branche peut échouer avec une quality gate « Not computed » : relancer le job `quality`.

## Recréer l'environnement

```powershell
./scripts/platform-down.ps1
./scripts/platform-up.ps1
```

`platform-down.ps1` supprime le cluster local et ses données. Ne pas utiliser `docker compose down -v` sauf remise à zéro volontaire de la démo métier.
