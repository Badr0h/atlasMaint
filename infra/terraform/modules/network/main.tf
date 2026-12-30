variable "name" {
  type = string
}

resource "terraform_data" "docker_network" {
  input = var.name

  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command     = "docker network inspect ${var.name} 2>$null; if ($LASTEXITCODE -ne 0) { docker network create ${var.name} }"
  }

  provisioner "local-exec" {
    when        = destroy
    interpreter = ["PowerShell", "-Command"]
    command     = "$ok = $false; for ($i = 0; $i -lt 20; $i++) { docker network inspect ${self.input} 2>$null | Out-Null; if ($LASTEXITCODE -ne 0) { $ok = $true; break }; docker network rm ${self.input} 2>$null | Out-Null; if ($LASTEXITCODE -eq 0) { $ok = $true; break }; Start-Sleep -Seconds 2 }; if (-not $ok) { throw 'Impossible de supprimer le réseau ${self.input}' }"
  }
}

output "network_name" {
  value = var.name
}
