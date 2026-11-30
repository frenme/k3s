# Optional: with CLOUDFLARE_API_TOKEN in <env>.env, every edge gets a proxied A record on the host of the env.
locals {
  cloudflare_enabled = nonsensitive(lookup(local.secrets, "CLOUDFLARE_API_TOKEN", "") != "")
  host               = try(local.deploy.host, "") != "" ? local.deploy.host : "${local.deploy.subdomain}.${local.deploy.domain}"
  edge_ips = merge(
    var.server.edge ? { server = hcloud_server.server.ipv4_address } : {},
    { for name, node in hcloud_server.node : name => node.ipv4_address if var.nodes[name].role == "edge" },
  )
}

provider "cloudflare" {
  # A placeholder keeps the provider quiet while DNS is off; no resource below exists then.
  api_token = local.cloudflare_enabled ? local.secrets.CLOUDFLARE_API_TOKEN : "unused"
}

data "cloudflare_zones" "domain" {
  count = local.cloudflare_enabled ? 1 : 0
  name  = local.deploy.domain
}

resource "cloudflare_dns_record" "edge" {
  for_each = local.cloudflare_enabled ? local.edge_ips : {}

  zone_id = data.cloudflare_zones.domain[0].result[0].id
  name    = local.host
  type    = "A"
  content = each.value
  ttl     = 1
  proxied = true
  comment = "${local.name} edge ${each.key}"
}
