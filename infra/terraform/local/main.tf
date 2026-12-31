terraform {
  required_version = ">= 1.6.0"
  # Identifiants lus dans AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (scripts/secrets.ps1).
  backend "s3" {
    bucket                      = "atlasmaint-tfstate"
    key                         = "local/terraform.tfstate"
    region                      = "us-east-1"
    endpoints                   = { s3 = "http://127.0.0.1:4566" }
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    use_path_style              = true
    use_lockfile                = true
  }
}

module "network" {
  source = "../modules/network"
  name   = "atlasmaint-net"
}

module "storage" {
  source  = "../modules/storage"
  network = module.network.network_name
}

module "cluster" {
  source       = "../modules/cluster"
  cluster_name = "atlasmaint"
  network      = module.network.network_name
  depends_on   = [module.storage]
}

output "kube_context" {
  value = module.cluster.kube_context
}

output "ingress_http" {
  value = "http://localhost:9080"
}
