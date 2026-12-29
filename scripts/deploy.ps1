param(
  [ValidateSet("dev", "recette", "prod")]
  [string]$Environment = "recette"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
kubectl --context=k3d-atlasmaint apply -k (Join-Path $root "k8s/overlays/$Environment")
kubectl --context=k3d-atlasmaint -n "atlasmaint-$Environment" rollout status deployment/api --timeout=300s
kubectl --context=k3d-atlasmaint -n "atlasmaint-$Environment" rollout status deployment/frontend --timeout=180s
Write-Host "Déploiement $Environment OK."
