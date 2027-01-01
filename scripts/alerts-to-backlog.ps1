# Boucle de retour : chaque alerte active d'Alertmanager devient une issue GitHub (le backlog).
# Une alerte deja ouverte n'est pas dupliquee.
#   .\scripts\alerts-to-backlog.ps1 -DryRun    affiche sans rien creer
#   .\scripts\alerts-to-backlog.ps1 -Cloud     lit le monitoring Azure
param(
  [switch]$Cloud,
  [switch]$DryRun,
  [string]$Repo = "Badr0h/atlasMaint",
  [int]$Port = 19093
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
if ($Cloud) {
  $target = "--kubeconfig=$(Join-Path $root 'infra/secrets/kubeconfig-azure')"
  $source = "cloud Azure"
} else {
  . (Join-Path $PSScriptRoot "kube-context.ps1")
  Set-AtlasMaintKubeContext
  $target = "--context=k3d-atlasmaint"
  $source = "plateforme locale"
}

$forward = Start-Process kubectl -ArgumentList $target, "-n", "monitoring", "port-forward", "svc/alertmanager", "${Port}:9093" -PassThru -WindowStyle Hidden
try {
  $alerts = $null
  foreach ($attempt in 1..20) {
    Start-Sleep -Seconds 1
    try {
      $alerts = Invoke-RestMethod "http://127.0.0.1:$Port/api/v2/alerts?active=true&silenced=false&inhibited=false"
      break
    } catch { if ($attempt -eq 20) { throw "Alertmanager injoignable : $($_.Exception.Message)" } }
  }
} finally {
  Stop-Process -Id $forward.Id -Force -ErrorAction SilentlyContinue
}

$alerts = @($alerts | ForEach-Object { $_ })
if (-not $alerts) { Write-Host "Aucune alerte active : rien a ajouter au backlog."; return }

if (-not $DryRun) {
  gh label create incident --repo $Repo --color B60205 --description "Alerte de supervision" --force | Out-Null
  $open = @(gh issue list --repo $Repo --label incident --state open --limit 100 --json title --jq ".[].title")
} else { $open = @() }

foreach ($alert in $alerts) {
  $labels = $alert.labels
  $where = @($labels.instance, $labels.node, "$($labels.namespace)/$($labels.pod)") |
    Where-Object { $_ -and $_ -ne "/" } | Select-Object -First 1
  $title = "[Incident] $($labels.alertname) - $where"
  if ($open -contains $title) { Write-Host "Deja au backlog : $title"; continue }

  $body = @"
**Alerte** : $($labels.alertname) ($($labels.severity))
**Resume** : $($alert.annotations.summary)
**Depuis** : $($alert.startsAt)
**Source** : $source

### A faire
- [ ] Diagnostiquer (tableau de bord Grafana, journaux Loki)
- [ ] Corriger le code, le pipeline ou l'infrastructure par une pull request
- [ ] Verifier que l'alerte est resolue

Procedure : docs/devops/RUNBOOK.md
"@
  if ($DryRun) { Write-Host "[essai] $title"; continue }
  $body | gh issue create --repo $Repo --title $title --label incident --body-file -
  if ($LASTEXITCODE -ne 0) { throw "Creation de l'issue impossible : $title" }
}
