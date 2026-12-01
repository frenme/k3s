A template for running a small product on Kubernetes. One repo holds a Go backend (app_backend), two web frontends (app_frontend and admin_frontend, the admin one is deployed with wrangler), and infra with Terraform, Helmfile and sealed secrets.

The Makefile wraps the tooling. ENV picks the environment and is local by default, which means a k3d cluster. The tools it expects are listed in TOOLS at the top: go, docker, kubectl, helm, helmfile, kubeseal, k3d, terraform, uv and npm.

CI runs on main and on tags starting with v, deploy runs from a tag. Both are in .github/workflows.
