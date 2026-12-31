# Secrets locaux : generes au premier passage, gardes dans infra/secrets (ignore par Git).

function New-RandomSecret {
  param([int]$Length = 32)
  $alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  $bytes = New-Object byte[] $Length
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $rng.Dispose()
  -join ($bytes | ForEach-Object { $alphabet[$_ % $alphabet.Length] })
}

function Get-AtlasMaintSecretsDir {
  $dir = Join-Path (Split-Path -Parent $PSScriptRoot) "infra/secrets"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  return $dir
}

function Get-OrCreateSecretFile {
  param([Parameter(Mandatory = $true)][string]$Name)
  $path = Join-Path (Get-AtlasMaintSecretsDir) $Name
  if (-not (Test-Path $path)) {
    Set-Content -Path $path -Value (New-RandomSecret) -Encoding ascii -NoNewline
  }
  return (Get-Content -Path $path -Raw).Trim()
}

# Identifiants du stockage d'etat Terraform (MinIO), exportes pour docker et pour le backend S3.
function Initialize-StateStoreEnv {
  $envFile = Join-Path (Get-AtlasMaintSecretsDir) "minio.env"
  if (-not (Test-Path $envFile)) {
    $container = docker ps -a --filter "name=^atlasmaint-tfstate$" --format "{{.Names}}"
    if ($container) {
      # Un stockage existe deja : on reprend ses identifiants pour ne rien perdre.
      $lines = docker inspect -f "{{range .Config.Env}}{{println .}}{{end}}" atlasmaint-tfstate |
        Where-Object { $_ -match "^MINIO_ROOT_(USER|PASSWORD)=" }
    } else {
      $lines = @("MINIO_ROOT_USER=atlasmaint", "MINIO_ROOT_PASSWORD=$(New-RandomSecret)")
    }
    Set-Content -Path $envFile -Value $lines -Encoding ascii
  }
  Get-Content $envFile | Where-Object { $_ -match "=" } | ForEach-Object {
    $key, $value = $_ -split "=", 2
    Set-Item -Path "env:$key" -Value $value
  }
  $env:AWS_ACCESS_KEY_ID = $env:MINIO_ROOT_USER
  $env:AWS_SECRET_ACCESS_KEY = $env:MINIO_ROOT_PASSWORD
  return $envFile
}
