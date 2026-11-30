locals {
  env_lines = sensitive([
    for line in split("\n", file("${path.module}/../deploy/environments/${var.environment}.env")) : trimspace(line)
    if trimspace(line) != "" && !startswith(trimspace(line), "#")
  ])
  secrets = sensitive({ for line in local.env_lines : regex("^([A-Z][A-Z0-9_]*)=", line)[0] => trimprefix(line, regex("^[A-Z][A-Z0-9_]*=", line)) })

  name = "k3s-${var.environment}"
  deploy = merge(
    yamldecode(file("${path.module}/../deploy/environments/common.yaml")),
    yamldecode(file("${path.module}/../deploy/environments/cloudflare.yaml")),
    yamldecode(file("${path.module}/../deploy/environments/${var.environment}.yaml")),
  )
  image       = "ubuntu-24.04"
  etcd_s3     = local.deploy.backups
  web_sources = local.deploy.cloudflareOnly ? local.deploy.cloudflare : ["0.0.0.0/0"]
  registry = lookup(local.secrets, "REGISTRY_HOST", "") == "" ? null : {
    host     = local.secrets.REGISTRY_HOST
    username = local.secrets.REGISTRY_USERNAME
    password = local.secrets.REGISTRY_PASSWORD
  }
  labels = { cluster = local.name }
}

provider "hcloud" {
  token = local.secrets.HCLOUD_TOKEN
}

resource "random_password" "token" {
  length  = 48
  special = false
}

resource "random_password" "agent_token" {
  length  = 48
  special = false
}

data "hcloud_ssh_keys" "existing" {}

locals {
  ssh_keys = { for i, key in var.ssh_public_keys : tostring(i) => join(" ", slice(split(" ", trimspace(key)), 0, 2)) }
  other_ssh_keys = {
    for k in data.hcloud_ssh_keys.existing.ssh_keys :
    join(" ", slice(split(" ", trimspace(k.public_key)), 0, 2)) => k.id if !startswith(k.name, "${local.name}-")
  }
}

resource "hcloud_ssh_key" "admin" {
  for_each   = { for i, key in var.ssh_public_keys : tostring(i) => key if !contains(keys(local.other_ssh_keys), local.ssh_keys[tostring(i)]) }
  name       = "${local.name}-${each.key}"
  public_key = each.value
  labels     = local.labels
}

locals {
  ssh_key_ids = [for i, key in local.ssh_keys : try(hcloud_ssh_key.admin[i].id, local.other_ssh_keys[key])]
}

resource "hcloud_firewall" "base" {
  name   = "${local.name}-base"
  labels = local.labels

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "22"
    source_ips = ["0.0.0.0/0"]
  }

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "6443"
    source_ips = var.api_sources
  }

  rule {
    direction  = "in"
    protocol   = "icmp"
    source_ips = ["0.0.0.0/0"]
  }
}

resource "hcloud_firewall" "web" {
  name   = "${local.name}-web"
  labels = local.labels

  lifecycle {
    precondition {
      condition     = var.server.edge || anytrue([for node in var.nodes : node.role == "edge"])
      error_message = "an edge is required to serve ingress: set server.edge = true or add a node with role edge"
    }
  }

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "80"
    source_ips = local.web_sources
  }

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "443"
    source_ips = local.web_sources
  }
}

resource "hcloud_placement_group" "core" {
  name   = "${local.name}-core"
  type   = "spread"
  labels = local.labels
}

resource "hcloud_server" "server" {
  name         = "${local.name}-server"
  location     = var.server.location
  server_type  = var.server.server_type
  image        = local.image
  ssh_keys     = local.ssh_key_ids
  firewall_ids = var.server.edge ? [hcloud_firewall.base.id, hcloud_firewall.web.id] : [hcloud_firewall.base.id]
  labels       = merge(local.labels, { role = var.server.edge ? "edge" : "core" })

  ignore_remote_firewall_ids = true
  placement_group_id         = hcloud_placement_group.core.id
  backups                    = var.server.backups
  delete_protection          = var.protected
  rebuild_protection         = var.protected

  user_data = templatefile("${path.module}/templates/server.yaml.tftpl", {
    token       = random_password.token.result
    agent_token = random_password.agent_token.result
    k3s_version = local.deploy.k3sVersion
    edge        = var.server.edge
    s3 = local.etcd_s3 ? {
      endpoint   = local.deploy.s3.endpoint
      bucket     = local.deploy.s3.bucket
      folder     = "${local.name}/etcd"
      access_key = local.secrets.S3_ACCESS_KEY_ID
      secret_key = local.secrets.S3_SECRET_ACCESS_KEY
    } : null
    registry = local.registry
  })

  public_net {
    ipv4_enabled = true
    ipv6_enabled = false
  }

  lifecycle {
    ignore_changes = [user_data, image, ssh_keys]
  }
}

resource "hcloud_server" "node" {
  for_each     = var.nodes
  name         = "${local.name}-${each.key}"
  location     = each.value.location
  server_type  = each.value.server_type
  image        = local.image
  ssh_keys     = local.ssh_key_ids
  firewall_ids = each.value.role == "edge" ? [hcloud_firewall.base.id, hcloud_firewall.web.id] : [hcloud_firewall.base.id]
  labels       = merge(local.labels, { role = each.value.role })

  ignore_remote_firewall_ids = true
  placement_group_id         = each.value.role == "core" ? hcloud_placement_group.core.id : null
  delete_protection          = var.protected && each.value.role == "core"
  rebuild_protection         = var.protected && each.value.role == "core"

  user_data = templatefile("${path.module}/templates/agent.yaml.tftpl", {
    token       = random_password.agent_token.result
    k3s_version = local.deploy.k3sVersion
    server_ip   = hcloud_server.server.ipv4_address
    role        = each.value.role
    registry    = local.registry
  })

  public_net {
    ipv4_enabled = true
    ipv6_enabled = false
  }

  lifecycle {
    ignore_changes = [user_data, image, ssh_keys]
  }
}

locals {
  node_cidrs = concat(
    ["${hcloud_server.server.ipv4_address}/32"],
    [for node in hcloud_server.node : "${node.ipv4_address}/32"],
  )
}

resource "hcloud_firewall" "nodes" {
  name   = "${local.name}-nodes"
  labels = local.labels

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "6443"
    source_ips = local.node_cidrs
  }

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "10250"
    source_ips = local.node_cidrs
  }

  rule {
    direction  = "in"
    protocol   = "tcp"
    port       = "9100"
    source_ips = local.node_cidrs
  }

  rule {
    direction  = "in"
    protocol   = "udp"
    port       = "51820"
    source_ips = local.node_cidrs
  }
}

resource "hcloud_firewall_attachment" "nodes" {
  firewall_id = hcloud_firewall.nodes.id
  server_ids  = concat([hcloud_server.server.id], [for node in hcloud_server.node : node.id])
}
