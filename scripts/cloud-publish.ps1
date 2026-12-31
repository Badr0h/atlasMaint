# Donne a GitHub Actions le kubeconfig limite et active le deploiement continu.
param([string]$Repo = "Badr0h/atlasMaint")

$ErrorActionPreference = "Stop"
$secrets = Join-Path (Split-Path -Parent $PSScriptRoot) "infra/secrets"
$kubeconfig = (Get-Content (Join-Path $secrets "kubeconfig-ci.b64") -Raw).Trim()
$ip = (Get-Content (Join-Path $secrets "public-ip.txt") -Raw).Trim()

gh secret set KUBE_CONFIG --repo $Repo --body $kubeconfig
if ($LASTEXITCODE -ne 0) { throw "Impossible d'enregistrer KUBE_CONFIG." }
gh variable set PUBLIC_IP --repo $Repo --body $ip
gh variable set CLOUD_DEPLOY --repo $Repo --body true
Write-Host "Deploiement continu actif vers $ip."
