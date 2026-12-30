function Test-AtlasMaintKubeApi {
  param(
    [Parameter(Mandatory = $true)][string]$HostName,
    [Parameter(Mandatory = $true)][int]$Port
  )
  $code = & curl.exe -k -m 4 -sS -o NUL -w "%{http_code}" "https://${HostName}:${Port}/readyz" 2>$null
  return ($code -eq "200" -or $code -eq "401")
}

function Set-AtlasMaintKubeContext {
  param(
    [string]$Context = "k3d-atlasmaint"
  )

  $server = kubectl config view --minify --context $Context -o jsonpath="{.clusters[0].cluster.server}"
  if (-not $server) { throw "Contexte Kubernetes $Context introuvable." }

  $uri = [Uri]$server
  $port = $uri.Port
  if ($port -le 0) { $port = 6443 }

  $candidates = New-Object System.Collections.Generic.List[string]
  $candidates.Add("127.0.0.1")
  Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.IPAddress -notlike "127.*" -and
      $_.IPAddress -notlike "169.254.*" -and
      $_.InterfaceAlias -notmatch "VMware|vEthernet|WSL|Hyper-V|Loopback|Docker"
    } |
    ForEach-Object { $candidates.Add($_.IPAddress) }

  foreach ($candidate in $candidates) {
    if (Test-AtlasMaintKubeApi -HostName $candidate -Port $port) {
      $cluster = "k3d-atlasmaint"
      if ($Context -like "k3d-*") { $cluster = $Context }
      if ($candidate -eq "127.0.0.1") {
        kubectl config set-cluster $cluster --server="https://127.0.0.1:${port}" --tls-server-name="" | Out-Null
      } else {
        kubectl config set-cluster $cluster --server="https://${candidate}:${port}" --tls-server-name="127.0.0.1" | Out-Null
      }
      kubectl --context $Context --request-timeout=15s get --raw /readyz | Out-Null
      return
    }
  }

  throw "API Kubernetes injoignable sur le port $port."
}
