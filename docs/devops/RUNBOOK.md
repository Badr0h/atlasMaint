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

Cloud : GitHub → Actions → **Rollback** → *Run workflow*, puis choisir l'environnement. La production demande la même approbation qu'un déploiement. Il faut au moins deux versions déployées.

Un déploiement cloud dont les pods ne démarrent pas est annulé automatiquement.

## Alertes

| Alerte | Condition | Premier réflexe |
|--------|-----------|-----------------|
| `ApiDown` | `up == 0` pendant 1 min | `kubectl -n <ns> get pods`, puis `logs deployment/api` |
| `HighErrorRate` | 5xx > 5 % pendant 2 min | logs API dans Grafana / Loki, retour arrière si la version est récente |
| `HighLatency` | p95 > 300 ms pendant 2 min | CPU et mémoire dans Grafana, `kubectl -n <ns> get hpa` |
| `ContainerMemoryHigh` | un conteneur dépasse 90 % de sa limite pendant 5 min | journaux du pod, augmenter la limite ou corriger la fuite |
| `NodeCpuHigh` | CPU du nœud > 90 % pendant 5 min | tableau « CPU par pod », identifier le consommateur |
| `NodeMemoryHigh` | mémoire du nœud > 90 % pendant 5 min | tableau « Mémoire par pod », réduire les replicas ou agrandir la VM |

Notifications : Alertmanager → Mailpit (local : http://localhost:9101 ; cloud : `kubectl -n monitoring port-forward svc/mailpit 8025`).

Test volontaire :

```powershell
kubectl -n atlasmaint-recette scale deployment/api --replicas=0
# attendre l'e-mail ApiDown, puis
kubectl -n atlasmaint-recette scale deployment/api --replicas=1
```

## Boucle de retour vers le backlog

```powershell
./scripts/alerts-to-backlog.ps1 -DryRun   # montre les issues qui seraient créées
./scripts/alerts-to-backlog.ps1           # crée une issue GitHub par alerte active, sans doublon
```

Ajouter `-Cloud` pour lire le monitoring Azure. Chaque issue porte le label `incident` ; la correction passe par une pull request.

## Montée en charge

```powershell
./scripts/load-test.ps1                              # recette locale
./scripts/load-test.ps1 -Cloud -Environment recette  # recette Azure
```

Le HPA ajoute un second pod API après environ deux minutes au-dessus de 70 % de CPU, et le retire après la charge.

## Arrêt et reprise du cloud

1. Arrêter : `gh variable set CLOUD_DEPLOY --body false --repo Badr0h/atlasMaint`, puis `az vm deallocate -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm`.
2. Reprendre : `az vm start -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm`, puis `./scripts/cloud-up.ps1 -PublishToGitHub` (rouvre le pare-feu à l'adresse du poste et réactive le déploiement continu).

## Dépannage

- Verrou Terraform resté posé après une coupure : vérifier qu'aucun Terraform ne tourne, puis `terraform force-unlock <ID affiché>` dans le dossier concerné.
- Images absentes du cluster local (`ImagePullBackOff`) : relancer `./scripts/platform-up.ps1`, qui les importe dans chaque nœud et échoue si l'import échoue.
- Port 8082 refusé par Docker : Windows l'a réservé ; `netsh interface ipv4 show excludedportrange protocol=tcp` le confirme.

## SonarCloud

Une première analyse d'une branche peut échouer avec une quality gate « Not computed » : relancer le job `quality`.

## Recréer un environnement en une commande

```powershell
./scripts/rebuild.ps1                 # local
./scripts/rebuild.ps1 -Target azure   # cloud (payant)
```

La destruction supprime le cluster et ses données. Pour Azure, le script vérifie d'abord que les images des trois branches existent. Ne pas utiliser `docker compose down -v` sauf remise à zéro volontaire de la démo métier.
