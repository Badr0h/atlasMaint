terraform {
  required_version = ">= 1.6.0"

  # Etat distant verrouille par bail de blob. Les valeurs sont passees par scripts/cloud-up.ps1.
  backend "azurerm" {}

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
}

locals {
  name = "${var.prefix}-cloud"
  tags = { project = var.prefix, managed_by = "terraform" }
}

resource "azurerm_resource_group" "this" {
  name     = "${local.name}-rg"
  location = var.location
  tags     = local.tags
}

module "network" {
  source              = "../modules/azure-network"
  name                = local.name
  location            = azurerm_resource_group.this.location
  resource_group_name = azurerm_resource_group.this.name
  admin_cidr          = var.admin_cidr
  tags                = local.tags
}

module "vm" {
  source              = "../modules/azure-vm"
  name                = local.name
  location            = azurerm_resource_group.this.location
  resource_group_name = azurerm_resource_group.this.name
  subnet_id           = module.network.subnet_id
  public_ip_id        = module.network.public_ip_id
  vm_size             = var.vm_size
  admin_username      = var.admin_username
  ssh_public_key      = var.ssh_public_key
  data_disk_gb        = var.data_disk_gb
  tags                = local.tags
}
