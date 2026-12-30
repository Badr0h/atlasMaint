param(
  [ValidateSet("dev", "recette", "prod")]
  [string]$Environment = "prod",
  [string]$Deployment = "api"
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "kube-context.ps1")
Set-AtlasMaintKubeContext
$ns = "atlasmaint-$Environment"
$ctx = "k3d-atlasmaint"
kubectl --context=$ctx -n $ns rollout undo "deployment/$Deployment"
kubectl --context=$ctx -n $ns rollout status "deployment/$Deployment" --timeout=480s
$frontendHistory = kubectl --context=$ctx -n $ns rollout history "deployment/frontend" 2>&1 | Out-String
if ($frontendHistory -match "REVISION" -and ($frontendHistory -split "`n" | Where-Object { $_ -match "^\d+" }).Count -gt 1) {
  kubectl --context=$ctx -n $ns rollout undo "deployment/frontend"
  kubectl --context=$ctx -n $ns rollout status "deployment/frontend" --timeout=120s
} else {
  Write-Host "Pas d'historique frontend, rollback API uniquement."
}
Write-Host "Rollback $Environment terminé."
