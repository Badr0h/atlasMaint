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
      if (-not $running) {
        docker run -d --name ${var.name} --network ${var.network} -p 4566:4566 -e SERVICES=s3 localstack/localstack:3.8
      }
    EOT
  }

  provisioner "local-exec" {
    when        = destroy
    interpreter = ["PowerShell", "-Command"]
    command     = "docker rm -f ${self.input.name}"
  }
}

output "endpoint" {
  value = "http://127.0.0.1:4566"
}

output "bucket" {
  value = "atlasmaint-tfstate"
}
