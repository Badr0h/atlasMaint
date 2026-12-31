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
. (Join-Path $PSScriptRoot "secrets.ps1")

Write-Host "== MinIO S3 (état Terraform distant persistant) =="
$store = docker ps -a --filter "name=^atlasmaint-tfstate$" --format "{{.Names}}"
docker volume create atlasmaint-tfstate-data | Out-Null
$minioEnv = Initialize-StateStoreEnv
if ($store) {
  $image = docker inspect -f "{{.Config.Image}}" atlasmaint-tfstate
  if ($image -notmatch "minio") {
    docker rm -f atlasmaint-tfstate | Out-Null
    $store = $null
  }
}
if (-not $store) {
  docker run -d --name atlasmaint-tfstate --user 0 -p 127.0.0.1:4566:9000 --env-file $minioEnv -v atlasmaint-tfstate-data:/bitnami/minio/data bitnamilegacy/minio:latest | Out-Null
} elseif ((docker inspect -f "{{.State.Running}}" atlasmaint-tfstate) -ne "true") {
  docker start atlasmaint-tfstate | Out-Null
}
Wait-Http "http://127.0.0.1:4566/minio/health/live" 90
docker exec atlasmaint-tfstate mc mb --ignore-existing local/atlasmaint-tfstate

Write-Host "== Terraform =="
Push-Location (Join-Path $root "infra/terraform/local")
terraform init -input=false -reconfigure
$ws = terraform workspace list
if ($ws -notmatch "recette") { terraform workspace new recette | Out-Null }
terraform workspace select recette | Out-Null
terraform apply -auto-approve -input=false
Pop-Location

. (Join-Path $PSScriptRoot "kube-context.ps1")
Set-AtlasMaintKubeContext

Write-Host "== Ansible =="
$ansibleDir = Join-Path $root "infra/ansible"
$ansibleKube = Join-Path $env:TEMP "atlasmaint-ansible.kubeconfig"
$apiServer = kubectl config view --minify --context k3d-atlasmaint -o jsonpath="{.clusters[0].cluster.server}"
$apiPort = ([Uri]$apiServer).Port
if ($apiPort -le 0) { $apiPort = 6443 }
kubectl --context=k3d-atlasmaint config view --raw --minify | Set-Content -Path $ansibleKube -Encoding ascii
kubectl --kubeconfig=$ansibleKube config set-cluster k3d-atlasmaint --server="https://host.docker.internal:${apiPort}" --insecure-skip-tls-verify=true | Out-Null
docker build -t atlasmaint-ansible:local $ansibleDir
docker run --rm `
  -v "${ansibleDir}:/work" `
  -v "${ansibleKube}:/root/.kube/config" `
  -w /work `
  --add-host=host.docker.internal:host-gateway `
  atlasmaint-ansible:local `
  playbook.yml -i inventory.ini
if ($LASTEXITCODE -ne 0) { Remove-Item $ansibleKube -Force; throw "Ansible a echoue." }
Remove-Item $ansibleKube -Force

Write-Host "== Images =="
docker build -t atlasmaint-api:local ./backend
if ($LASTEXITCODE -ne 0) { throw "Construction de l'image API impossible." }
docker build -t atlasmaint-frontend:local ./frontend
if ($LASTEXITCODE -ne 0) { throw "Construction de l'image frontend impossible." }
# Le relais WSL peut reprendre le port de l'API pendant la construction : on revalide l'adresse.
Set-AtlasMaintKubeContext

# Les images du stockage de k3s sont importees aussi : un DNS capricieux dans les noeuds
# ne doit pas bloquer la creation des volumes des bases de donnees.
$storage = kubectl --context k3d-atlasmaint -n kube-system get deployment local-path-provisioner -o "jsonpath={.spec.template.spec.containers[0].image}"
$helper = kubectl --context k3d-atlasmaint -n kube-system get configmap local-path-config -o "jsonpath={.data.helperPod\.yaml}" |
  Select-String -Pattern 'image:\s*"?([^"\s]+)' | ForEach-Object { $_.Matches[0].Groups[1].Value }
$public = @(
  "pgvector/pgvector:pg17",
  "grafana/grafana:11.3.1",
  "axllent/mailpit:v1.21.8",
  "prom/prometheus:v2.55.1",
  "prom/alertmanager:v0.27.0",
  "grafana/loki:3.2.1",
  "grafana/promtail:3.2.1"
) + $storage + $helper | Select-Object -Unique
foreach ($image in $public) {
  foreach ($attempt in 1..5) {
    docker pull -q $image
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 10
  }
}
$images = @("atlasmaint-api:local", "atlasmaint-frontend:local") + $public
foreach ($image in $images) {
  docker image inspect $image | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Image absente : $image" }
}

# "k3d image import" annonce un succes meme quand il echoue (stockage containerd de Docker Desktop) :
# on exporte la variante linux/amd64, on l'importe dans chaque noeud et on controle le code de sortie.
$tar = Join-Path $env:TEMP "atlasmaint-images.tar"
docker save --platform linux/amd64 -o $tar @images
if ($LASTEXITCODE -ne 0) { throw "Export des images impossible." }
$nodes = docker ps --filter "label=k3d.cluster=atlasmaint" --format "{{.Names}}" | Where-Object { $_ -match "-(server|agent)-\d+$" }
if (-not $nodes) { throw "Aucun noeud k3d en cours d'execution." }
foreach ($node in $nodes) {
  Write-Host "Import des images dans $node"
  docker cp $tar "${node}:/atlasmaint-images.tar"
  if ($LASTEXITCODE -ne 0) { throw "Copie des images impossible vers $node" }
  docker exec $node ctr -n k8s.io images import /atlasmaint-images.tar
  if ($LASTEXITCODE -ne 0) { throw "Import des images impossible dans $node" }
  docker exec $node rm /atlasmaint-images.tar
}
Remove-Item $tar -Force

# Si le stockage a echoue a telecharger son image avant l'import, on le relance.
kubectl --context k3d-atlasmaint -n kube-system rollout status deployment/local-path-provisioner --timeout=20s
if ($LASTEXITCODE -ne 0) {
  kubectl --context k3d-atlasmaint -n kube-system delete pod -l app=local-path-provisioner
  kubectl --context k3d-atlasmaint -n kube-system rollout status deployment/local-path-provisioner --timeout=180s
  if ($LASTEXITCODE -ne 0) { throw "Le stockage du cluster (local-path-provisioner) ne demarre pas." }
}

Write-Host "== Secrets et TLS =="
$jwt = New-RandomSecret -Length 48
$pgPass = New-RandomSecret -Length 24
foreach ($envName in @("dev", "recette", "prod")) {
  $ns = "atlasmaint-$envName"
  kubectl --context k3d-atlasmaint create namespace $ns --dry-run=client -o yaml | kubectl apply -f -
  $existingSecret = kubectl --context k3d-atlasmaint -n $ns get secret atlasmaint-secrets --ignore-not-found -o name
  if (-not $existingSecret) {
    kubectl --context k3d-atlasmaint -n $ns create secret generic atlasmaint-secrets `
      --from-literal=POSTGRES_DB=atlasmaint `
      --from-literal=POSTGRES_USER=atlas `
      --from-literal=POSTGRES_PASSWORD=$pgPass `
      --from-literal=JWT_SECRET=$jwt `
      --from-literal=JWT_EXPIRATION_MS=86400000 | Out-Null
  } else {
    Write-Host "Secret $ns déjà présent, conservation."
  }
}

$grafanaPassword = Get-OrCreateSecretFile -Name "grafana-password.txt"
kubectl --context k3d-atlasmaint -n monitoring create secret generic grafana-admin `
  --from-literal=password=$grafanaPassword --dry-run=client -o yaml | kubectl --context k3d-atlasmaint apply -f -

$tlsDir = Get-AtlasMaintSecretsDir
$openssl = "C:\Program Files\Git\usr\bin\openssl.exe"
if (-not (Test-Path $openssl)) { $openssl = "openssl" }
foreach ($pair in @(
    @{ ns = "atlasmaint-dev"; host = "dev.atlasmaint.local" },
    @{ ns = "atlasmaint-recette"; host = "recette.atlasmaint.local" },
    @{ ns = "atlasmaint-prod"; host = "prod.atlasmaint.local" },
    @{ ns = "monitoring"; host = "grafana.atlasmaint.local" }
  )) {
  $crt = Join-Path $tlsDir "$($pair.ns).crt"
  $key = Join-Path $tlsDir "$($pair.ns).key"
  $san = "DNS:$($pair.host)"
  if ($pair.ns -eq "monitoring") {
    $san = "DNS:grafana.atlasmaint.local,DNS:mailpit.atlasmaint.local,DNS:prometheus.atlasmaint.local"
  }
  & $openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout $key -out $crt -subj "/CN=$($pair.host)" -addext "subjectAltName=$san" | Out-Null
  kubectl --context k3d-atlasmaint -n $pair.ns create secret tls atlasmaint-tls --cert=$crt --key=$key --dry-run=client -o yaml | kubectl apply -f -
}

Write-Host "== Kubernetes =="
kubectl --context k3d-atlasmaint apply -k k8s/overlays/dev
kubectl --context k3d-atlasmaint apply -k k8s/overlays/recette
kubectl --context k3d-atlasmaint apply -k k8s/overlays/prod
kubectl --context k3d-atlasmaint apply -k k8s/monitoring
if ($LASTEXITCODE -ne 0) { throw "Deploiement du monitoring impossible." }

foreach ($ns in @("atlasmaint-dev", "atlasmaint-recette", "atlasmaint-prod")) {
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/postgres --timeout=180s
  if ($LASTEXITCODE -ne 0) { throw "Postgres non prêt dans $ns" }
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/api --timeout=360s
  if ($LASTEXITCODE -ne 0) { throw "API non prête dans $ns" }
  kubectl --context k3d-atlasmaint -n $ns rollout status deployment/frontend --timeout=180s
  if ($LASTEXITCODE -ne 0) { throw "Frontend non prêt dans $ns" }
}

Write-Host ""
Write-Host "Plateforme prête."
Write-Host "Recette : http://localhost:30081"
Write-Host "Prod    : http://localhost:30082"
Write-Host "Dev     : http://localhost:30080"
Write-Host "Ingress : http://localhost:9080 (Host: recette.atlasmaint.local / prod.atlasmaint.local)"
Write-Host "Grafana : http://localhost:9100 (admin, mot de passe dans infra/secrets/grafana-password.txt)"
Write-Host "Compose local inchangé : http://localhost:3000"
