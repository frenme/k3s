# infra

Paths are relative to `infra/`; commands run from the repository root.

```
terraform/   Hetzner servers, firewalls, k3s cloud-init
k3d/         the local cluster
deploy/      Helmfile, own charts, settings per environment
```

| ENV | cluster | namespace |
|---|---|---|
| `local` | k3d | `app` |
| `dev` | Hetzner | `app-dev` |
| `prod` | Hetzner | `app-prod` |

## Defaults

- Postgres: one instance, no replica; PgBouncer in front.
- Backups (etcd and Postgres) are off: `backups: false`.
- No certificates in the cluster: HTTPS is Cloudflare's, SSL mode Full.
- Ports 80 and 443 of the edges are open to everyone (`cloudflareOnly: false`).
- `dev` runs without metrics and traces: services, logs and a plain Grafana.
- One core server (control plane, databases, services) and one or more edge servers (Traefik and the gateway only), or one server for everything: `edge = true` inside `server` and no `nodes`.
- Database passwords are derived from `DB_SECRET` and the service name, not stored.
- Automatic reboots and k3s upgrades (`autoUpdates`) are on in prod only.

## Local

```bash
make up         # build images, create k3d, deploy
make e2e        # tests
make status     # pods and autoscalers
make logs s=users
make restart s=gateway
make down
```

## Dev or prod

1. Once per project: `make init`. It asks for your `domain` (hosts are `dev.<domain>` and `prod.<domain>`) and puts your SSH public key into the tfvars. `DOMAIN`, `SSH_KEY_FILE` and `YES=1` make it non-interactive.
2. Edit `terraform/envs/<env>.tfvars`: `server` is the core, `nodes` are edges.
3. `make env-file ENV=<env>` (the keys are in `dev.env.example` and `prod.env.example`) creates `infra/deploy/environments/<env>.env` (git-ignored) with new passwords and a JWT key; add `HCLOUD_TOKEN` and the keys you need (`S3_*`, `REGISTRY_*`, `ALERTS_TELEGRAM_BOT_TOKEN`). Keep a copy in a password manager. Sealing comes after the servers exist (`make bootstrap` does it): `make sealed-secrets seal-cert seal ENV=<env>`, then commit `infra/deploy/sealed/<env>.yaml` and `<env>.pem`.
4. `make push REGISTRY=<registry> TAG=<tag>` builds every service of `backend/cmd` for `linux/amd64` into a registry the servers can pull.
5. `make bootstrap ENV=<env> REGISTRY=<registry> TAG=<tag>`: servers, kubeconfig, wait until every node is Ready, deploy. The steps also run alone: `make infra-plan`, `infra-apply`, `kubeconfig` (`HOST=<ip>` overrides the Terraform ip), `wait-nodes`, `deploy`.
6. Remove everything: `protected = false` in the tfvars, `make infra-apply ENV=<env>`, `make infra-destroy ENV=<env>`. Servers are billed by the hour.

In Cloudflare: proxy the domain and set SSL/TLS to Full.

### Your own Ubuntu server instead of Hetzner

```bash
make install-host ROLE=single HOST=<ip>                  # one server for everything
make install-host ROLE=server HOST=<core ip>             # core
make install-host ROLE=edge HOST=<ip> SERVER=<core ip>   # edge (or ROLE=core)
make kubeconfig ENV=<env> HOST=<core ip>
REGISTRY=<registry> TAG=<tag> make deploy ENV=<env>
```

Same k3s version and settings as the cloud-init, but no firewalls: open 22, 80 and 443 to the world yourself, and let the servers reach each other (6443 of the core, UDP 51820 and TCP 10250 between all).

## dev and prod on one domain

Every environment is its own cluster with its own Terraform workspace, secrets and kube context. They can share one Hetzner project, but never deploy two environments to the same cluster (see `AGENTS.md`).

- Apply environments one after another: the Terraform workspace is global to `terraform/`.
- Edges around the world: put every edge IP into `prod.<domain>` as proxied A records. Cloudflare keeps a client on one of them and switches within seconds when it dies; it does not pick the nearest (that needs Cloudflare Load Balancing).
- A gateway far from the core pays about two round trips to the core per authenticated call: +0.2 s from the US, +0.35 s from Singapore (2 ms next to the core).
- The Ingress serves only `<subdomain>.<domain>`; any other hostname answers 404.

## Changing the setup

| I want | Do |
|---|---|
| a new service | one line in `deploy/environments/common.yaml` `apps`: `<name>: {}` (options: `deploy/environments/apps.schema.json`) |
| an edge in another region | add an entry to `nodes` in the tfvars, `make infra-apply` |
| remove a node | delete its entry, `make infra-apply`, then `kubectl delete node k3s-<env>-<name>` |
| a Postgres replica | a `nodes` entry with `role = "core"` and `postgres.instances: 2` in the env file (failover needs the API on the core server) |
| backups | a real S3 in `s3` of `common.yaml`, `S3_*` keys in the env file, `backups: true` |
| restore Postgres | with `backups: true`: `releaseValues.postgres.restore: {enabled: true, serverName: <old name>}` in the env file and a new `postgres.backupServerName` |
| origin only through Cloudflare | `cloudflareOnly: true`; refresh the ranges with `make cloudflare-ips` |
| automatic reboots and upgrades | `autoUpdates: true` in the env file |
| a private registry | `REGISTRY_HOST`, `REGISTRY_USERNAME`, `REGISTRY_PASSWORD` in the env file, only for servers created after the change |

## CI

GitHub Actions (`.github/workflows`). A pull request runs only the checks of the parts it changes: `go` (gofmt, vet, golangci-lint, the generated OpenAPI, unit and integration tests), `admin` and `app` (lint, tests, build), `infra` (the Helm lint and the Terraform checks); the e2e tests run only locally (`make up e2e`). `release`: a `v*` tag builds and scans the images and deploys dev through `deploy.yml`; prod is by hand: `gh workflow run deploy.yml --ref <tag> -f environment=prod`. The deploy from GitHub's runner needs one repository secret, `KUBECONFIG` (the contexts `k3s-dev` and `k3s-prod`). The sealed files in the repository are all the secrets a deploy needs.

### Self-hosted runners

Ready, but off: every job runs on GitHub's `ubuntu-latest` until the repository variable `RUNS_ON` is `self-hosted`.

1. `make runner ENV=dev [HOST=<core ip>]` (needs `gh` logged in as an admin of the repository) installs two runners on the core server, and updates them when run again. `make runner ENV=prod` adds a deploy-only runner to prod. The registration token goes to the server on the stdin of SSH and is never printed; it is not in cloud-init, because the `user_data` of a server is served by the metadata address.
2. In the repository settings (Actions, General) require approval for workflows of fork pull requests from outside collaborators: the repository is public. The checks never use the server for a fork anyway.
3. `gh variable set RUNS_ON --body self-hosted`; delete it to go back to GitHub, no file changes.

| runner (user) | on | labels | jobs |
|---|---|---|---|
| `<env>-checks` (`ci-checks`) | servers with `ciBuilds: true` in `<env>.yaml` (dev) | `checks` | the checks of pull requests from this repository |
| `<env>-release` (`ci-release`) | every server with a runner | `deploy-<env>`, plus `release` with `ciBuilds` | the images, the Trivy scan (`release`) and the deploy of its env |

- Each runner is the systemd service `ci-runner@<user>` of its own user without sudo, with its own rootless Docker (`ci-docker@<user>`, binaries in `/opt/ci/docker`, no Docker daemon as root next to k3s) and a daily `docker system prune` (`ci-prune@<user>.timer`). The `linux/arm64` images need no QEMU: the Dockerfile cross-compiles Go and runs nothing in the target stage. Docker and buildx follow the versions in `scripts/runner.sh`; the runner updates itself.
- Resources: a runner takes one job at a time, and both share `ci.slice`: at most half of the CPUs and 3/8 of the memory of the server (throttled from 85% of that), with a low CPU and IO weight, so the pods win when they compete. The dev `cpx22` (2 CPUs, 4 GB) leaves CI 1 CPU and 1.5 GB: enough to deploy, slow for the checks and builds; give dev a bigger server or set `ciBuilds: false` there.
- `ci-release` takes only pushes and manual runs of `main` and `v*` tags (job started hook `/opt/ci/trusted-ref.sh`). It reaches the API on `127.0.0.1:6443` with the token of the ServiceAccount `ci-deploy` in `kube-system`, bound to `cluster-admin` (`helmfile sync` installs CRDs, ClusterRoles and releases in `kube-system`, and Kubernetes lets nobody grant rights it lacks), and uses no GitHub secret. Revoke it with `kubectl delete clusterrolebinding ci-deploy`.
- `ci-checks` runs the code of any branch, so it has no cluster credentials and cannot read the homes of the other users, `/etc/rancher`, the metadata address (its `user_data` holds the k3s tokens) or the pod and service networks (`ci-firewall.service`, iptables for the group `ci`).
- On the server: `systemctl status ci-runner@ci-release`, `journalctl -u ci-runner@ci-checks`, `systemctl status ci.slice`.

Rules for agents and details: [AGENTS.md](AGENTS.md).
