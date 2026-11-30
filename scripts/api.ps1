# Helpers PowerShell pour tester l'API AtlasMaint : . .\scripts\api.ps1
$script:Api = if ($env:ATLAS_API) { $env:ATLAS_API } else { 'http://localhost:8082' }

function Get-AtlasToken([string]$email, [string]$password = 'AtlasMaint2026!') {
    $body = [Text.Encoding]::UTF8.GetBytes((@{ email = $email; password = $password } | ConvertTo-Json))
    (Invoke-RestMethod "$script:Api/api/auth/login" -Method Post -ContentType 'application/json; charset=utf-8' -Body $body).token
}

function Invoke-Atlas([string]$token, [string]$method, [string]$path, $body = $null) {
    $params = @{
        Uri         = "$script:Api$path"
        Method      = $method
        Headers     = @{ Authorization = "Bearer $token" }
        ContentType = 'application/json; charset=utf-8'
    }
    if ($null -ne $body) {
        $params.Body = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6))
    }
    try {
        Invoke-RestMethod @params
    } catch {
        $stream = $_.Exception.Response.GetResponseStream()
        $reader = New-Object IO.StreamReader($stream, [Text.Encoding]::UTF8)
        [pscustomobject]@{ httpStatus = $_.Exception.Response.StatusCode.value__; error = ($reader.ReadToEnd() | ConvertFrom-Json) }
    }
}
