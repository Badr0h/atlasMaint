$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Refresh-Path {
  $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
    [System.Environment]::GetEnvironmentVariable("Path", "User")
}

function Wait-Http($url, $seconds = 120) {
  $deadline = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $deadline) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
      if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { return }
    } catch { Start-Sleep -Seconds 3 }
  }
  throw "Timeout en attendant $url"
}

Refresh-Path

Write-Host "== LocalStack S3 (état Terraform distant) =="
$store = docker ps -a --filter "name=^atlasmaint-tfstate$" --format "{{.Names}}"
if (-not $store) {
  docker run -d --name atlasmaint-tfstate -p 4566:4566 -e SERVICES=s3 localstack/localstack:3.8 | Out-Null
} elseif ((docker inspect -f "{{.State.Running}}" atlasmaint-tfstate) -ne "true") {
  docker start atlasmaint-tfstate | Out-Null
}
Wait-Http "http://127.0.0.1:4566/_localstack/health" 90
docker run --rm --entrypoint awslocal localstack/localstack:3.8 --endpoint-url http://host.docker.internal:4566 s3 mb s3://atlasmaint-tfstate 2>$null
if ($LASTEXITCODE -ne 0) {
  docker exec atlasmaint-tfstate awslocal s3 mb s3://atlasmaint-tfstate
}

Write-Host "== Terraform =="
Push-Location (Join-Path $root "infra/terraform/local")
terraform init -input=false
$ws = terraform workspace list
if ($ws -notmatch "recette") { terraform workspace new recette | Out-Null }
terraform workspace select recette | Out-Null
terraform apply -auto-approve -input=false
Pop-Location

$server = kubectl config view --minify --context k3d-atlasmaint -o jsonpath="{.clusters[0].cluster.server}"
if ($server) {
  $server = $server -replace "host.docker.internal", "127.0.0.1"
  kubectl config set-cluster k3d-atlasmaint --server=$server | Out-Null
}

Write-Host "== Ansible =="
$ansibleDir = Join-Path $root "infra/ansible"
$ansibleKube = Join-Path $env:TEMP "atlasmaint-ansible.kubeconfig"
kubectl --context=k3d-atlasmaint config view --raw --minify | ForEach-Object {
  $_ -replace "127.0.0.1", "host.docker.internal" -replace "localhost", "host.docker.internal"
} | Set-Content -Path $ansibleKube -Encoding ascii
kubectl --kubeconfig=$ansibleKube config set-cluster k3d-atlasmaint --insecure-skip-tls-verify=true | Out-Null
docker build -t atlasmaint-ansible:local $ansibleDir
docker run --rm `
  -v "${ansibleDir}:/work" `
  -v "${ansibleKube}:/root/.kube/config" `
  -w /work `
  --add-host=host.docker.internal:host-gateway `
  atlasmaint-ansible:local `
  playbook.yml -i inventory.ini
kubectl --context k3d-atlasmaint wait --for=condition=Ready node --all --timeout=180s
kubectl --context k3d-atlasmaint -n kube-system get deploy metrics-server
$monitoringNs = kubectl --context k3d-atlasmaint get ns monitoring --ignore-not-found -o name
if (-not $monitoringNs) { kubectl --context k3d-atlasmaint create namespace monitoring }

Write-Host "== Images =="
docker build -t atlasmaint-api:local ./backend
docker build -t atlasmaint-frontend:local ./frontend
docker pull pgvector/pgvector:pg17
docker pull grafana/grafana:11.3.1
docker pull axllent/mailpit:v1.21.8
docker pull prom/prometheus:v2.55.1
docker pull prom/alertmanager:v0.27.0
docker pull grafana/loki:3.2.1
docker pull grafana/promtail:3.2.1
k3d image import atlasmaint-api:local atlasmaint-frontend:local pgvector/pgvector:pg17 grafana/grafana:11.3.1 axllent/mailpit:v1.21.8 prom/prometheus:v2.55.1 prom/alertmanager:v0.27.0 grafana/loki:3.2.1 grafana/promtail:3.2.1 -c atlasmaint

Write-Host "== Secrets et TLS =="
$jwt = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
$pgPass = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
foreach ($envName in @("dev", "recette", "prod")) {
  $ns = "atlasmaint-$envName"
  kubectl --context k3d-atlasmaint create namespace $ns --dry-run=client -o yaml | kubectl apply -f -
  kubectl --context k3d-atlasmaint -n $ns create secret generic atlasmaint-secrets `
    --from-literal=POSTGRES_DB=atlasmaint `
    --from-literal=POSTGRES_USER=atlas `
    --from-literal=POSTGRES_PASSWORD=$pgPass `
    --from-literal=JWT_SECRET=$jwt `
    --from-literal=JWT_EXPIRATION_MS=86400000 `
    --dry-run=client -o yaml | kubectl apply -f -
}

$tlsDir = Join-Path $root "infra/secrets"
New-Item -ItemType Directory -Force -Path $tlsDir | Out-Null
$openssl = "C:\Program Files\Git\usr\bin\openssl.exe"
if (-not (Test-Path $openssl)) { $openssl = "openssl" }
foreach ($pair in @(
    @{ ns = "atlasmaint-dev"; host = "dev.atlasmaint.local" },
    @{ ns = "atlasmaint-recette"; host = "recette.atlasmaint.local" },
    @{ ns = "atlasmaint-prod"; host = "prod.atlasmaint.local" }
  )) {
  $crt = Join-Path $tlsDir "$($pair.ns).crt"
  $key = Join-Path $tlsDir "$($pair.ns).key"
  & $openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout $key -out $crt -subj "/CN=$($pair.host)" | Out-Null
  kubectl --context k3d-atlasmaint -n $pair.ns create secret tls atlasmaint-tls --cert=$crt --key=$key --dry-run=client -o yaml | kubectl apply -f -
}

Write-Host "== Kubernetes =="
kubectl --context k3d-atlasmaint apply -k k8s/overlays/dev
kubectl --context k3d-atlasmaint apply -k k8s/overlays/recette
kubectl --context k3d-atlasmaint apply -k k8s/overlays/prod
kubectl --context k3d-atlasmaint apply -k k8s/monitoring

foreach ($ns in @("atlasmaint-dev", "atlasmaint-recette", "atlasmaint-prod")) {
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/postgres --timeout=180s
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/api --timeout=360s
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/frontend --timeout=180s
}

Write-Host ""
Write-Host "Plateforme prête."
Write-Host "Recette : http://localhost:30081"
Write-Host "Prod    : http://localhost:30082"
Write-Host "Dev     : http://localhost:30080"
Write-Host "Ingress : http://localhost:9080 (Host: recette.atlasmaint.local / prod.atlasmaint.local)"
Write-Host "Compose local inchangé : http://localhost:3000"
