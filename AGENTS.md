# AGENTS.md

A template backend: Go microservices and the infrastructure they run on (k3s on Hetzner, k3d locally).

- `app_backend/` the Go code. Read `app_backend/AGENTS.md` before changing it.
- `infra/` Terraform, k3d, Helmfile and charts. Read `infra/AGENTS.md` before changing it.
- `admin_frontend/` the admin panel, `app_frontend/` the web app and `landing/` a static landing template, all on Cloudflare Pages. Read the `AGENTS.md` of the one you change.
- The root holds the `Makefile` (every command, `make help`), `.github/workflows`, `renovate.json` and `secrets.local.example` (copy it to the git-ignored `secrets.local` for local secrets such as the Cloudflare token).

Rules for every task:

- Work only in the part you were asked about.
- Never print or copy secrets, connection strings or tokens.
- Investigating a cluster is read-only unless the user asks for an action.
