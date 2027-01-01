# Detruit puis recree un environnement complet en une seule commande, sans question.
#   .\scripts\rebuild.ps1                 plateforme locale (k3d)
#   .\scripts\rebuild.ps1 -Target azure   plateforme Azure (payant) : VM, k3s, 3 environnements
# Les donnees des bases de la plateforme detruite sont perdues. La stack Compose n'est pas touchee.
param(
  [ValidateSet("local", "azure")]
  [string]$Target = "local",
  [string]$Location = "denmarkeast",
  [string]$Repo = "Badr0h/atlasMaint"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$watch = [Diagnostics.Stopwatch]::StartNew()

# Controles avant destruction : on ne detruit que si la reconstruction peut aboutir.
docker info --format "{{.ServerVersion}}" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Docker ne repond pas." }
if ($Target -eq "azure") {
  az account show -o none
  if ($LASTEXITCODE -ne 0) { throw "Lancez 'az login' d'abord." }
  gh auth status 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Lancez 'gh auth login' d'abord." }
  git fetch -q origin
  if ($LASTEXITCODE -ne 0) { throw "git fetch a echoue." }
  foreach ($branch in "develop", "recette", "main") {
    $sha = git rev-parse "origin/$branch"
    foreach ($image in "atlasmaint-api", "atlasmaint-frontend") {
      docker buildx imagetools inspect "ghcr.io/badr0h/${image}:$sha" | Out-Null
      if ($LASTEXITCODE -ne 0) { throw "Image ${image}:$sha absente de GHCR (CI de $branch terminee ?). Rien n'a ete detruit." }
    }
  }
}

if ($Target -eq "local") {
  & (Join-Path $PSScriptRoot "platform-down.ps1")
  Set-Location $root
  & (Join-Path $PSScriptRoot "platform-up.ps1")
} else {
  & (Join-Path $PSScriptRoot "cloud-down.ps1") -Location $Location -Repo $Repo -Force
  Set-Location $root
  & (Join-Path $PSScriptRoot "cloud-up.ps1") -Location $Location -PublishToGitHub
}

Write-Host ("Environnement {0} detruit puis recree en {1:mm\:ss}." -f $Target, $watch.Elapsed)
