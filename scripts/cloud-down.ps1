# Detruit la plateforme cloud (la VM ne coute plus rien). L'etat Terraform est conserve.
param(
  [string]$Location = "denmarkeast",
  [string]$Repo = "Badr0h/atlasMaint",
  [switch]$Force   # sans confirmation (utilise par scripts/rebuild.ps1)
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot "cloud-env.ps1")

Push-Location (Join-Path $root "infra/terraform/azure")
try {
  Initialize-CloudEnv -Location $Location
  if ($Force) { terraform destroy -auto-approve -input=false }
  else { terraform destroy }   # demande une confirmation
  Assert-Success "terraform destroy"
} finally { Pop-Location }

gh variable set CLOUD_DEPLOY --repo $Repo --body false
Write-Host "Plateforme cloud detruite, deploiement continu desactive."
