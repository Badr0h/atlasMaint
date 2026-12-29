variable "cluster_name" {
  type    = string
  default = "atlasmaint"
}

variable "network" {
  type = string
}

resource "terraform_data" "k3d_cluster" {
  input = var.cluster_name

  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command     = <<-EOT
      $existing = k3d cluster list --no-headers 2>$null | Select-String "${var.cluster_name}"
      if (-not $existing) {
        k3d cluster create ${var.cluster_name} --network ${var.network} --servers 1 --agents 1 --port "9080:80@loadbalancer" --port "9443:443@loadbalancer" --port "30080:30080@server:0" --port "30081:30081@server:0" --port "30082:30082@server:0" --port "9100:30090@server:0" --port "9101:30091@server:0" --wait
      }
      k3d kubeconfig merge ${var.cluster_name} --kubeconfig-merge-default --kubeconfig-switch-context
      $server = kubectl config view --minify --context k3d-${var.cluster_name} -o jsonpath="{.clusters[0].cluster.server}"
      $server = $server -replace "host.docker.internal", "127.0.0.1"
      kubectl config set-cluster k3d-${var.cluster_name} --server=$server
      kubectl --context k3d-${var.cluster_name} wait --for=condition=Ready node --all --timeout=180s
    EOT
  }

  provisioner "local-exec" {
    when        = destroy
    interpreter = ["PowerShell", "-Command"]
    command     = "k3d cluster delete ${self.input}"
  }
}

output "cluster_name" {
  value = var.cluster_name
}

output "kube_context" {
  value = "k3d-${var.cluster_name}"
}
