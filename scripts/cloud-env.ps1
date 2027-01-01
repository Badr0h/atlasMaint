# Prepare la session Azure : abonnement, etat Terraform distant et variables. Utilise par cloud-up / cloud-down.
. (Join-Path $PSScriptRoot "secrets.ps1")

function Assert-Success([string]$Step) {
  if ($LASTEXITCODE -ne 0) { throw "$Step : echec (code $LASTEXITCODE)." }
}

# Une coupure reseau pendant "apply" laisse l'etat dans errored.tfstate : on le renvoie, puis on reprend.
function Invoke-TerraformApply {
  foreach ($attempt in 1..3) {
    if (Test-Path "errored.tfstate") {
      terraform state push errored.tfstate
      if ($LASTEXITCODE -eq 0) { Remove-Item "errored.tfstate" }
    }
    if (-not (Test-Path "errored.tfstate")) {
      terraform apply -auto-approve -input=false
      if ($LASTEXITCODE -eq 0) { return }
    }
    if ($attempt -lt 3) {
      Write-Warning "terraform apply : tentative $attempt en echec, nouvel essai dans 30 secondes."
      Start-Sleep -Seconds 30
    }
  }
  throw "terraform apply : echec apres 3 tentatives."
}

# Meme principe pour "destroy" : relancer reprend la ou la coupure a eu lieu.
function Invoke-TerraformDestroy {
  foreach ($attempt in 1..3) {
    if (Test-Path "errored.tfstate") {
      terraform state push errored.tfstate
      if ($LASTEXITCODE -eq 0) { Remove-Item "errored.tfstate" }
    }
    if (-not (Test-Path "errored.tfstate")) {
      terraform destroy -auto-approve -input=false
      if ($LASTEXITCODE -eq 0) { return }
    }
    if ($attempt -lt 3) {
      Write-Warning "terraform destroy : tentative $attempt en echec, nouvel essai dans 30 secondes."
      Start-Sleep -Seconds 30
    }
  }
  throw "terraform destroy : echec apres 3 tentatives."
}

function Initialize-CloudEnv {
  param([string]$Location = "denmarkeast")

  $account = az account show -o json | ConvertFrom-Json
  Assert-Success "az account show (lancez 'az login')"
  $env:ARM_SUBSCRIPTION_ID = $account.id

  foreach ($provider in "Microsoft.Storage", "Microsoft.Network", "Microsoft.Compute") {
    az provider register -n $provider --wait
    Assert-Success "Enregistrement $provider"
  }

  # Etat distant : compte de stockage dedie, hors du groupe de la plateforme pour survivre a sa destruction.
  $stateRg = "atlasmaint-tfstate-rg"
  $stateAccount = "atlasmainttf" + ($account.id -replace "-", "").Substring(0, 10)
  az group create -n $stateRg -l $Location -o none
  Assert-Success "Groupe de l'etat Terraform"
  az storage account create -n $stateAccount -g $stateRg -l $Location --sku Standard_LRS --min-tls-version TLS1_2 --allow-blob-public-access false -o none
  Assert-Success "Compte de stockage de l'etat"
  $env:ARM_ACCESS_KEY = az storage account keys list -g $stateRg -n $stateAccount --query "[0].value" -o tsv
  Assert-Success "Cle du compte de stockage"
  az storage container create -n tfstate --account-name $stateAccount --account-key $env:ARM_ACCESS_KEY -o none
  Assert-Success "Conteneur tfstate"

  $key = Join-Path (Get-AtlasMaintSecretsDir) "azure_vm"
  if (-not (Test-Path $key)) {
    ssh-keygen -q -t ed25519 -N '""' -C atlas -f $key
    Assert-Success "Creation de la cle SSH"
  }

  $env:TF_VAR_location = $Location
  $env:TF_VAR_ssh_public_key = (Get-Content "$key.pub" -Raw).Trim()
  $env:TF_VAR_admin_cidr = (Invoke-RestMethod "https://api.ipify.org").Trim() + "/32"

  # "init" interroge le registre Terraform : on reessaie s'il ne repond pas.
  foreach ($attempt in 1..3) {
    terraform init -input=false -reconfigure `
      -backend-config="resource_group_name=$stateRg" `
      -backend-config="storage_account_name=$stateAccount" `
      -backend-config="container_name=tfstate" `
      -backend-config="key=cloud.tfstate"
    if ($LASTEXITCODE -eq 0) { return }
    if ($attempt -lt 3) {
      Write-Warning "terraform init : tentative $attempt en echec, nouvel essai dans 30 secondes."
      Start-Sleep -Seconds 30
    }
  }
  throw "terraform init : echec apres 3 tentatives."
}
