variable "name" {
  type    = string
  default = "atlasmaint-tfstate"
}

variable "network" {
  type = string
}

resource "terraform_data" "state_store" {
  input = {
    name    = var.name
    network = var.network
  }

  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command     = <<-EOT
      $running = docker ps -a --filter "name=^${var.name}$" --format "{{.Names}}"
      docker volume create ${var.name}-data | Out-Null
      if (-not $running) {
        docker run -d --name ${var.name} --user 0 -p 4566:9000 -e MINIO_ROOT_USER=atlasmaint -e MINIO_ROOT_PASSWORD=atlasmaint-tfstate -v ${var.name}-data:/bitnami/minio/data bitnamilegacy/minio:latest
      } elseif ((docker inspect -f "{{.State.Running}}" ${var.name}) -ne "true") {
        docker start ${var.name} | Out-Null
      }
    EOT
  }

  provisioner "local-exec" {
    when        = destroy
    interpreter = ["PowerShell", "-Command"]
    command     = "Write-Host 'MinIO conserve: il heberge l etat Terraform distant.'"
  }
}

output "endpoint" {
  value = "http://127.0.0.1:4566"
}

output "bucket" {
  value = "atlasmaint-tfstate"
}
