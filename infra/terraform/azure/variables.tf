variable "location" {
  type    = string
  default = "francecentral"
}

variable "prefix" {
  type    = string
  default = "atlasmaint"
}

variable "vm_size" {
  description = "8 Go : trois environnements et le monitoring tiennent sur un noeud."
  type        = string
  default     = "Standard_B2ms"
}

variable "admin_username" {
  type    = string
  default = "atlas"
}

variable "ssh_public_key" {
  type = string
}

variable "admin_cidr" {
  description = "Seule adresse autorisee en SSH, HTTP et HTTPS (ex. 203.0.113.10/32)."
  type        = string
}

variable "data_disk_gb" {
  type    = number
  default = 32
}
