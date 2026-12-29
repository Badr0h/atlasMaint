# Runbook AtlasMaint

## Santé

```powershell
kubectl -n atlasmaint-recette get pods
kubectl -n atlasmaint-prod get pods
Invoke-WebRequest http://localhost:30081
Invoke-WebRequest http://localhost:30082
```

## Rollback < 5 min

```powershell
./scripts/rollback.ps1 -Environment prod
./scripts/rollback.ps1 -Environment recette
```

## Alertes

Règles Prometheus :

1. `ApiDown` — cible `up == 0` pendant 1 min
2. `HighErrorRate` — 5xx > 5 % pendant 2 min
3. `HighLatency` — p95 > 300 ms pendant 2 min

Notification : Alertmanager → Mailpit (`mailpit.atlasmaint.local` ou port-forward `svc/mailpit 8025`).

Test volontaire :

```powershell
kubectl -n atlasmaint-recette scale deployment/api --replicas=0
# attendre ApiDown, puis
kubectl -n atlasmaint-recette scale deployment/api --replicas=1
```

## Recréer l'environnement

```powershell
./scripts/platform-down.ps1
./scripts/platform-up.ps1
```

## Compose

Ne pas utiliser `docker compose down -v` sauf remise à zéro volontaire de la démo métier.
