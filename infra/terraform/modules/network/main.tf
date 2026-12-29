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
    command     = "docker network rm ${self.input}"
  }
}

output "network_name" {
  value = var.name
}
