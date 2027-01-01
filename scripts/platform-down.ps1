$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
  [System.Environment]::GetEnvironmentVariable("Path", "User")

. (Join-Path $PSScriptRoot "secrets.ps1")
Initialize-StateStoreEnv | Out-Null

Push-Location (Join-Path $root "infra/terraform/local")
if (Test-Path ".terraform") {
  terraform destroy -auto-approve -input=false
  if ($LASTEXITCODE -ne 0) { Pop-Location; throw "terraform destroy a echoue." }
}
Pop-Location

# Filet de securite : ces ressources sont en general deja supprimees par Terraform, l'erreur est normale.
$ErrorActionPreference = "Continue"
k3d cluster delete atlasmaint 2>$null | Out-Null
docker network rm atlasmaint-net 2>$null | Out-Null
Write-Host "Environnement Kubernetes / IaC détruit. La stack Compose n'a pas été touchée."
