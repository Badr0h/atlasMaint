output "public_ip" {
  value = module.network.public_ip
}

output "admin_username" {
  value = var.admin_username
}

output "resource_group" {
  value = azurerm_resource_group.this.name
}

output "vm_name" {
  value = module.vm.vm_name
}
