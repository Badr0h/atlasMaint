# Cree la plateforme cloud complete en une commande : Terraform, Ansible (k3s), puis les trois environnements.
param(
  [string]$Location = "denmarkeast",
  [switch]$PublishToGitHub
)

$ErrorActionPreference = "Stop"
$OutputEncoding = New-Object Text.UTF8Encoding $false
[Console]::OutputEncoding = $OutputEncoding
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
. (Join-Path $PSScriptRoot "cloud-env.ps1")
$secrets = Get-AtlasMaintSecretsDir

Write-Host "== Terraform (Azure) =="
Push-Location (Join-Path $root "infra/terraform/azure")
try {
  Initialize-CloudEnv -Location $Location
  Invoke-TerraformApply
  $ip = terraform output -raw public_ip
  $user = terraform output -raw admin_username
} finally { Pop-Location }
Set-Content -Path (Join-Path $secrets "public-ip.txt") -Value $ip -Encoding ascii -NoNewline

Write-Host "== Ansible (k3s sur la VM) =="
$ansibleDir = Join-Path $root "infra/ansible"
Set-Content -Path (Join-Path $secrets "inventory-azure.ini") -Encoding ascii -Value @(
  "[cloud]",
  "atlasmaint ansible_host=$ip ansible_user=$user ansible_ssh_private_key_file=/tmp/key"
)
docker build -q -t atlasmaint-ansible:local $ansibleDir
Assert-Success "Image Ansible"
docker run --rm --entrypoint sh `
  -v "${ansibleDir}:/work:ro" -v "${secrets}:/secrets" -w /work `
  -e ANSIBLE_HOST_KEY_CHECKING=False `
  atlasmaint-ansible:local `
  -c "install -m 600 /secrets/azure_vm /tmp/key && ansible-playbook -i /secrets/inventory-azure.ini cloud.yml"
Assert-Success "Ansible"

$kubeconfig = Join-Path $secrets "kubeconfig-azure"
# Une fonction ne transmet pas d'elle-meme le pipeline a un programme : on le relaie.
function k {
  if ($MyInvocation.ExpectingInput) { $input | kubectl --kubeconfig=$kubeconfig @args }
  else { kubectl --kubeconfig=$kubeconfig @args }
}

function Set-Namespace($name) { k create namespace $name --dry-run=client -o yaml | k apply -f - | Out-Null }

Write-Host "== Namespaces, droits de deploiement et secrets =="
foreach ($ns in "atlasmaint-dev", "atlasmaint-recette", "atlasmaint-prod", "monitoring") { Set-Namespace $ns }
k apply -f k8s/cloud/rbac/deployer.yaml
Assert-Success "RBAC"

foreach ($envName in "dev", "recette", "prod") {
  $ns = "atlasmaint-$envName"
  if (-not (k -n $ns get secret atlasmaint-secrets --ignore-not-found -o name)) {
    k -n $ns create secret generic atlasmaint-secrets `
      --from-literal=POSTGRES_DB=atlasmaint `
      --from-literal=POSTGRES_USER=atlas `
      --from-literal=POSTGRES_PASSWORD=$(New-RandomSecret -Length 24) `
      --from-literal=JWT_SECRET=$(New-RandomSecret -Length 48) `
      --from-literal=JWT_EXPIRATION_MS=86400000 | Out-Null
    Assert-Success "Secret $ns"
  }
}

$openssl = "C:\Program Files\Git\usr\bin\openssl.exe"
if (-not (Test-Path $openssl)) { $openssl = "openssl" }
foreach ($pair in @(
    @{ ns = "atlasmaint-dev"; name = "dev" },
    @{ ns = "atlasmaint-recette"; name = "recette" },
    @{ ns = "atlasmaint-prod"; name = "prod" },
    @{ ns = "monitoring"; name = "grafana" })) {
  $hostName = "$($pair.name).$ip.nip.io"
  $crt = Join-Path $secrets "azure-$($pair.name).crt"
  $key = Join-Path $secrets "azure-$($pair.name).key"
  $ErrorActionPreference = "Continue"
  & $openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout $key -out $crt -subj "/CN=$hostName" -addext "subjectAltName=DNS:$hostName" 2>$null
  $ErrorActionPreference = "Stop"
  Assert-Success "Certificat $hostName"
  k -n $pair.ns create secret tls atlasmaint-tls --cert=$crt --key=$key --dry-run=client -o yaml | k apply -f - | Out-Null
}

$grafanaPassword = Get-OrCreateSecretFile -Name "grafana-password-azure.txt"
k -n monitoring create secret generic grafana-admin --from-literal=password=$grafanaPassword --dry-run=client -o yaml | k apply -f - | Out-Null

Write-Host "== Deploiement initial =="
function Install-Overlay($path, $tag) {
  $manifest = (kubectl kustomize $path) -join "`n"
  Assert-Success "kustomize $path"
  $manifest.Replace("IMAGE_TAG", $tag).Replace("PUBLIC_IP", $ip) | k apply -f -
  Assert-Success "apply $path"
}

foreach ($attempt in 1..3) {
  git fetch -q origin
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 20
}
foreach ($pair in @(
    @{ name = "dev"; branch = "develop" },
    @{ name = "recette"; branch = "recette" },
    @{ name = "prod"; branch = "main" })) {
  $sha = git rev-parse "origin/$($pair.branch)"
  Assert-Success "Branche $($pair.branch)"
  Install-Overlay "k8s/cloud/$($pair.name)" $sha
}
Install-Overlay "k8s/cloud/monitoring" "unused"

foreach ($ns in "atlasmaint-dev", "atlasmaint-recette", "atlasmaint-prod") {
  foreach ($deployment in "postgres", "api", "frontend") {
    k -n $ns rollout status "deployment/$deployment" --timeout=600s
    Assert-Success "$ns/$deployment"
  }
}

Write-Host "== Kubeconfig limite pour GitHub Actions =="
$token = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String((k -n cicd get secret deployer-token -o "jsonpath={.data.token}")))
$ca = k -n cicd get secret deployer-token -o "jsonpath={.data.ca\.crt}"
$ci = @"
apiVersion: v1
kind: Config
clusters:
  - name: atlasmaint
    cluster:
      server: https://${ip}:6443
      certificate-authority-data: $ca
users:
  - name: deployer
    user:
      token: $token
contexts:
  - name: atlasmaint
    context: { cluster: atlasmaint, user: deployer }
current-context: atlasmaint
"@
Set-Content -Path (Join-Path $secrets "kubeconfig-ci.b64") -Encoding ascii -NoNewline `
  -Value ([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($ci)))

if ($PublishToGitHub) { & (Join-Path $PSScriptRoot "cloud-publish.ps1") }

Write-Host ""
Write-Host "Plateforme cloud prete (acces limite a votre adresse IP, certificats auto-signes)."
foreach ($name in "dev", "recette", "prod", "grafana") { Write-Host "  https://$name.$ip.nip.io" }
Write-Host "Grafana : admin / mot de passe dans infra/secrets/grafana-password-azure.txt"
if (-not $PublishToGitHub) { Write-Host "Pour activer le deploiement continu : .\scripts\cloud-publish.ps1" }
