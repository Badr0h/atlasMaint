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

## Recréer l'environnement

```powershell
./scripts/platform-down.ps1
./scripts/platform-up.ps1
```

`platform-down.ps1` supprime le cluster local et ses données. Ne pas utiliser `docker compose down -v` sauf remise à zéro volontaire de la démo métier.
