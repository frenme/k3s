SHELL := /bin/bash

ENV ?= local
CLUSTER ?= k3s-base
TAG ?= dev
REGISTRY ?= k3s-base
COMMIT ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo none)
export REGISTRY TAG

BACKEND := backend
GO_SERVICES := $(notdir $(wildcard $(BACKEND)/cmd/*))
ENV_FILE := infra/deploy/environments/$(ENV).yaml
NAMESPACE := $(shell sed -n 's/^namespace: *//p' $(ENV_FILE))
CONTEXT := $(shell sed -n 's/^kubeContext: *//p' $(ENV_FILE))
KUBECTL := kubectl --context $(CONTEXT) -n $(NAMESPACE)
# Whether the server of a remote env also runs the checks and the release builds of CI (make runner).
CI_BUILDS := $(or $(shell sed -n 's/^ciBuilds: *//p' $(ENV_FILE)),false)
CNPG := kubectl cnpg --context $(CONTEXT) -n $(NAMESPACE)
HELMFILE := helmfile -f infra/deploy/helmfile.yaml.gotmpl -e $(ENV)
TERRAFORM := terraform -chdir=infra/terraform
SSH_USER ?= root
SCRIPT := uv run -q --no-project --with pyyaml==6.0.4 python infra/scripts
MCP_IMAGE := grafana/mcp-grafana:2.1.1
WRANGLER_VERSION := 4.169.1
MCP_TOOLS := search,datasource,prometheus,loki,tempo,alerting,dashboard,navigation
TOOLS := go golangci-lint docker kubectl helm helmfile kubeseal k3d terraform kubectl-cnpg uv npm openssl gh
ADMIN := admin_frontend
APP_WEB := app_frontend

define terraform
	$(TERRAFORM) init -input=false >/dev/null
	$(TERRAFORM) workspace select -or-create $(ENV)
	$(TERRAFORM) $(1) -var-file=envs/$(ENV).tfvars
endef

.PHONY: help doctor init cloudflare-ips local-only remote-only registry-set
.PHONY: fmt lint openapi test test-integration e2e images push
.PHONY: up down deploy template status logs restart grafana
.PHONY: db-status db-promote psql backup-now
.PHONY: admin app web-check web-deploy
.PHONY: infra-plan infra-apply infra-destroy kubeconfig runner wait-nodes bootstrap sealed-secrets env-file seal seal-cert install-host agent-kubeconfig mcp

help:
	@grep -hE '^[a-z0-9-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "%-18s %s\n", $$1, $$2}'

doctor: ## check that every required tool is installed
	@missing=0; for t in $(TOOLS); do command -v $$t >/dev/null && echo "ok      $$t" || { echo "missing $$t"; missing=1; }; done; exit $$missing

init: ## first setup: your domain and your SSH key in the tfvars
	@infra/scripts/init.sh

cloudflare-ips: ## refresh the Cloudflare ranges in infra/deploy/environments/cloudflare.yaml
	@set -o pipefail; f=infra/deploy/environments/cloudflare.yaml; { echo "cloudflare:"; curl -fsSL https://www.cloudflare.com/ips-v4 | grep -E '^[0-9.]+/[0-9]+$$' | sed 's/^/  - /'; } > $$f.new && mv $$f.new $$f && git diff --stat -- $$f

local-only:
	@[ "$(ENV)" = local ] || { echo "this target works only with ENV=local"; exit 1; }

remote-only:
	@[ "$(ENV)" != local ] || { echo "this target needs ENV=dev or ENV=prod"; exit 1; }

registry-set:
	@[ "$(REGISTRY)" != k3s-base ] && [ "$(TAG)" != dev ] || { echo "set REGISTRY and TAG, for example REGISTRY=ghcr.io/me/app TAG=v1"; exit 1; }

fmt: ## format go code
	cd $(BACKEND) && golangci-lint fmt ./...

lint: ## formatting, golangci-lint, the k3s config check and lint every release of ENV
	cd $(BACKEND) && golangci-lint fmt --diff ./...
	cd $(BACKEND) && golangci-lint run ./...
	infra/scripts/check-k3s.sh
	$(if $(filter local,$(ENV)),,REGISTRY=lint.invalid TAG=lint) $(HELMFILE) lint

openapi: ## regenerate openapi/*.yaml from the code
	go -C $(BACKEND) run ./openapi

test: ## unit tests
	go -C $(BACKEND) test -race -count=1 ./...

test-integration: ## tests against a real postgres and redis (needs docker)
	go -C $(BACKEND) test -tags integration -count=1 ./...

e2e: local-only ## end to end tests against the local ingress
	go -C $(BACKEND) test -tags e2e -count=1 ./e2e

images: ## build container images tagged REGISTRY/<service>:TAG
	@for s in $(GO_SERVICES); do docker build -q --build-arg SERVICE=$$s --build-arg VERSION=$(TAG) --build-arg COMMIT=$(COMMIT) -t $(REGISTRY)/$$s:$(TAG) $(BACKEND) || exit 1; done

push: registry-set ## build for linux/amd64 and push every image: make push REGISTRY=ghcr.io/me/app TAG=v1
	@for s in $(GO_SERVICES); do docker buildx build --platform linux/amd64 --build-arg SERVICE=$$s --build-arg VERSION=$(TAG) --build-arg COMMIT=$(COMMIT) -t $(REGISTRY)/$$s:$(TAG) --push $(BACKEND) || exit 1; done

up: local-only images ## build, create the local cluster if needed, load images and deploy
	k3d cluster get $(CLUSTER) >/dev/null 2>&1 || k3d cluster create --config infra/k3d/cluster.yaml --wait
	k3d image import -c $(CLUSTER) $(addprefix $(REGISTRY)/,$(addsuffix :$(TAG),$(GO_SERVICES)))
	$(HELMFILE) sync
	@# The local tag never changes, so the services restart to run the images just imported.
	@for s in $(GO_SERVICES); do r=$$($(KUBECTL) get deployment,daemonset -l app.kubernetes.io/name=$$s -o name) && $(KUBECTL) rollout restart $$r || exit 1; done
	@for s in $(GO_SERVICES); do r=$$($(KUBECTL) get deployment,daemonset -l app.kubernetes.io/name=$$s -o name) && $(KUBECTL) rollout status $$r --timeout=5m || exit 1; done

down: local-only ## delete the local cluster
	k3d cluster delete $(CLUSTER)

deploy: ## deploy everything to ENV
	$(HELMFILE) sync

template: ## render every manifest of ENV
	$(HELMFILE) template

status: ## pods and autoscalers
	$(KUBECTL) get pods,hpa -o wide

logs: ## tail logs: make logs s=users
	$(KUBECTL) logs -l app.kubernetes.io/name=$(s) -f --tail=100

restart: ## rolling restart: make restart s=gateway
	@r=$$($(KUBECTL) get deployment,daemonset -l app.kubernetes.io/name=$(s) -o name); \
	$(KUBECTL) rollout restart $$r && $(KUBECTL) rollout status $$r

grafana: ## open grafana on http://localhost:3001 (3000 is the admin panel)
	kubectl --context $(CONTEXT) -n monitoring port-forward svc/monitoring-grafana 3001:80

db-status: ## database cluster, replication and backups
	$(CNPG) status postgres

db-promote: ## move the primary to an instance: make db-promote ENV=prod INSTANCE=postgres-1
	$(CNPG) promote postgres $(INSTANCE)

psql: ## psql on the primary
	$(CNPG) psql postgres -- -d app

backup-now: ## take a database backup immediately
	$(CNPG) backup postgres -m plugin --plugin-name barman-cloud.cloudnative-pg.io

admin: ## the admin panel on http://localhost:3000, the backend URL and an admin JWT are set in its sidebar
	cd $(ADMIN) && { [ -d node_modules ] || npm ci; } && npm run dev

app: ## the web app on http://localhost:5173
	cd $(APP_WEB) && { [ -d node_modules ] || npm ci; } && npm run dev

web-check: ## lint, test and build both frontends
	@for d in $(ADMIN) $(APP_WEB); do (cd $$d && { [ -d node_modules ] || npm ci; } && npm run lint && npm test && npm run build) || exit 1; done

web-deploy: ## publish a frontend to Cloudflare Pages: make web-deploy WEB=admin_frontend (project name in its wrangler.jsonc, needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID from secrets.local)
	@[ -f "$(WEB)/wrangler.jsonc" ] || { echo "usage: make web-deploy WEB=$(ADMIN)|$(APP_WEB)"; exit 1; }
	@set -euo pipefail; [ ! -f secrets.local ] || { set -a; . ./secrets.local; set +a; }; \
	[ -n "$${CLOUDFLARE_API_TOKEN:-}" ] && [ -n "$${CLOUDFLARE_ACCOUNT_ID:-}" ] || { echo "set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in secrets.local or the environment"; exit 1; }; \
	cd $(WEB) && { [ -d node_modules ] || npm ci; } && npm run build && npx --yes wrangler@$(WRANGLER_VERSION) pages deploy --branch main

infra-plan: remote-only ## plan servers of ENV
	$(call terraform,plan)

infra-apply: remote-only ## create or update servers of ENV
	$(call terraform,apply)

infra-destroy: remote-only ## destroy servers of ENV
	$(call terraform,destroy)

kubeconfig: remote-only ## kubeconfig of the core server, waits for k3s: make kubeconfig ENV=prod [HOST=1.2.3.4]
	@set -euo pipefail; \
	host="$(HOST)"; \
	[ -n "$$host" ] || host=$$($(TERRAFORM) init -input=false >/dev/null && $(TERRAFORM) workspace select $(ENV) >/dev/null && $(TERRAFORM) output -raw server_ip); \
	raw=""; \
	for _ in $$(seq 120); do \
		raw=$$(ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=5 $(SSH_USER)@$$host cat /etc/rancher/k3s/k3s.yaml 2>/dev/null) && break; \
		raw=""; echo "waiting for k3s on $$host"; sleep 5; \
	done; \
	[ -n "$$raw" ] || { echo "k3s did not come up on $$host"; exit 1; }; \
	echo "$$raw" | sed -e "s/127.0.0.1/$$host/" -e "s/: default$$/: $(CONTEXT)/" > kubeconfig-$(ENV).yaml; \
	echo "KUBECONFIG=$$PWD/kubeconfig-$(ENV).yaml"

runner: remote-only ## GitHub Actions runners on the core server of ENV, run again to update them: make runner ENV=dev [HOST=1.2.3.4]
	@set -euo pipefail; \
	host="$(HOST)"; \
	[ -n "$$host" ] || host=$$($(TERRAFORM) init -input=false >/dev/null && $(TERRAFORM) workspace select $(ENV) >/dev/null && $(TERRAFORM) output -raw server_ip); \
	repo=$$(gh repo view --json nameWithOwner -q .nameWithOwner); \
	token=$$(gh api -X POST repos/$$repo/actions/runners/registration-token -q .token); \
	ssh -o StrictHostKeyChecking=accept-new $(SSH_USER)@$$host 'cat > /usr/local/sbin/ci-runner && chmod 755 /usr/local/sbin/ci-runner' < infra/scripts/runner.sh; \
	printf '%s\n' "$$token" | ssh $(SSH_USER)@$$host /usr/local/sbin/ci-runner $(ENV) $(CONTEXT) $$repo $(CI_BUILDS)

wait-nodes: remote-only ## wait until every server of ENV is Ready (uses kubeconfig-ENV.yaml)
	@set -euo pipefail; \
	want=$$($(TERRAFORM) workspace select $(ENV) >/dev/null && $(TERRAFORM) output -raw node_count); \
	for _ in $$(seq 180); do \
		have=$$(kubectl --kubeconfig kubeconfig-$(ENV).yaml get nodes --no-headers 2>/dev/null | awk '$$2=="Ready"' | wc -l | tr -d ' ') || true; \
		echo "$$have of $$want nodes are Ready"; \
		[ "$$have" = "$$want" ] && exit 0; \
		sleep 5; \
	done; \
	echo "not every node became Ready"; exit 1

bootstrap: registry-set ## servers, kubeconfig, sealing for the new cluster and deploy in one go (images must be pushed): make bootstrap ENV=prod REGISTRY=... TAG=...
	$(MAKE) infra-apply ENV=$(ENV)
	$(MAKE) kubeconfig ENV=$(ENV)
	$(MAKE) wait-nodes ENV=$(ENV)
	KUBECONFIG=$(CURDIR)/kubeconfig-$(ENV).yaml $(MAKE) sealed-secrets seal-cert seal ENV=$(ENV)
	KUBECONFIG=$(CURDIR)/kubeconfig-$(ENV).yaml $(MAKE) deploy ENV=$(ENV)

sealed-secrets: remote-only ## install the Sealed Secrets controller of ENV, needed before seal-cert on a new cluster
	REGISTRY=unused.invalid TAG=unused $(HELMFILE) sync -l name=sealed-secrets

env-file: remote-only ## create infra/deploy/environments/ENV.env with new passwords: make env-file ENV=prod
	@$(SCRIPT)/env_file.py $(ENV)

seal: remote-only ## seal infra/deploy/environments/ENV.env into infra/deploy/sealed/ENV.yaml (commit it): make seal ENV=prod
	@$(SCRIPT)/seal.py $(ENV)

seal-cert: remote-only ## fetch the public sealing key of the ENV cluster into infra/deploy/sealed/ENV.pem
	@set -euo pipefail; mkdir -p infra/deploy/sealed; out=infra/deploy/sealed/$(ENV).pem; trap 'rm -f $$out.new' EXIT; \
	kubeseal --context $(CONTEXT) --controller-namespace kube-system --controller-name sealed-secrets-controller --fetch-cert > $$out.new; \
	mv $$out.new $$out; echo "wrote $$out"

install-host: ## k3s on your own Ubuntu server: make install-host ROLE=server|single|edge|core HOST=1.2.3.4 [SERVER=core ip]
	@[ -n "$(ROLE)" ] && [ -n "$(HOST)" ] || { echo "usage: make install-host ROLE=server|single|edge|core HOST=<ip> [SERVER=<core ip>]"; exit 1; }
	@infra/scripts/install-host.sh $(ROLE) $(HOST) $(SERVER)

agent-kubeconfig: ## read-only kubeconfig for AI agents: make agent-kubeconfig ENV=prod
	@set -euo pipefail; umask 077; out=kubeconfig-agent-$(ENV).yaml; \
	server=$$(kubectl config view --raw --minify --context $(CONTEXT) -o jsonpath='{.clusters[0].cluster.server}'); \
	ca=$$(kubectl config view --raw --minify --context $(CONTEXT) -o jsonpath='{.clusters[0].cluster.certificate-authority-data}'); \
	token=$$(kubectl --context $(CONTEXT) -n kube-system get secret agent-token -o jsonpath='{.data.token}' | base64 -d); \
	printf 'apiVersion: v1\nkind: Config\nclusters:\n  - name: agent-$(ENV)\n    cluster:\n      server: %s\n      certificate-authority-data: %s\nusers:\n  - name: agent-$(ENV)\n    user:\n      token: %s\ncontexts:\n  - name: agent-$(ENV)\n    context:\n      cluster: agent-$(ENV)\n      user: agent-$(ENV)\ncurrent-context: agent-$(ENV)\n' "$$server" "$$ca" "$$token" > $$out; \
	echo "KUBECONFIG=$$PWD/$$out"

mcp: ## grafana MCP server over stdio for AI agents: make -s mcp ENV=prod
	@set -euo pipefail; out=$$(mktemp); \
	kubectl --context $(CONTEXT) -n monitoring port-forward svc/monitoring-grafana :80 >$$out 2>&1 & pf=$$!; \
	trap 'kill $$pf 2>/dev/null; rm -f $$out' EXIT; \
	GRAFANA_PASSWORD=$$(kubectl --context $(CONTEXT) -n monitoring get secret grafana-admin -o jsonpath='{.data.admin-password}' | base64 -d); export GRAFANA_PASSWORD; \
	for _ in $$(seq 100); do port=$$(sed -n 's/^Forwarding from 127.0.0.1:\([0-9]*\).*/\1/p' $$out); [ -n "$$port" ] && break; sleep 0.1; done; \
	[ -n "$$port" ] || { cat $$out >&2; exit 1; }; \
	docker run --rm -i -q -e GRAFANA_URL=http://host.docker.internal:$$port -e GRAFANA_USERNAME=admin -e GRAFANA_PASSWORD \
		$(MCP_IMAGE) -t stdio --enabled-tools $(MCP_TOOLS) --disable-write --usage-stats disabled
