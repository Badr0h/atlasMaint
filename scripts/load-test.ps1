# Envoie de la charge sur l'API d'un environnement pour observer le HPA (1 -> 2 pods).
#   .\scripts\load-test.ps1                              recette locale
#   .\scripts\load-test.ps1 -Cloud -Environment dev      environnement cloud
param(
  [ValidateSet("dev", "recette", "prod")]
  [string]$Environment = "recette",
  [ValidateRange(60, 900)]
  [int]$Seconds = 360,
  [switch]$Cloud
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
if ($Cloud) { $target = "--kubeconfig=$(Join-Path $root 'infra/secrets/kubeconfig-azure')" }
else {
  . (Join-Path $PSScriptRoot "kube-context.ps1")
  Set-AtlasMaintKubeContext
  $target = "--context=k3d-atlasmaint"
}
$ns = "atlasmaint-$Environment"

# Le pod de charge tourne dans "monitoring", autorise par les NetworkPolicies a joindre l'API.
$manifest = @'
apiVersion: v1
kind: Pod
metadata:
  name: atlasmaint-load
  namespace: monitoring
spec:
  restartPolicy: Never
  activeDeadlineSeconds: __SECONDS__
  containers:
    - name: load
      image: busybox:1.36
      command: ["sh", "-c"]
      args:
        - 'for i in $(seq 1 30); do (while true; do wget -q -O /dev/null http://api.__NS__.svc:8080/api/health; done) & done; sleep __SECONDS__'
      resources:
        requests: { cpu: 50m, memory: 32Mi }
        limits: { cpu: 500m, memory: 128Mi }
'@.Replace("__SECONDS__", "$Seconds").Replace("__NS__", $ns)

kubectl $target -n monitoring delete pod atlasmaint-load --ignore-not-found | Out-Null
$manifest | kubectl $target apply -f -
if ($LASTEXITCODE -ne 0) { throw "Impossible de lancer la charge." }
try {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 20
    kubectl $target -n $ns get hpa api --no-headers
    $replicas = kubectl $target -n $ns get deployment api -o "jsonpath={.status.readyReplicas}"
    if ([int]$replicas -ge 2) { Write-Host "Le HPA a ajoute un second pod API (pret)."; break }
  }
} finally {
  kubectl $target -n monitoring delete pod atlasmaint-load --ignore-not-found --wait=false
}
