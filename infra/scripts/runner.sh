#!/usr/bin/env bash
# The GitHub Actions runners of this server, as root (make runner copies and runs it). Safe to run again, which also
# updates them. Usage: runner.sh <env> <kube context> <owner/repo> <builds>, the registration token on stdin.
# ci-release takes only jobs of main and v* tags: the deploy of <env> with its own kubeconfig and, when <builds> is
# true, the release builds. ci-checks (only when <builds> is true) takes the checks of pull requests and cannot reach
# the cluster. Both run rootless Docker and share ci.slice, so the builds leave the pods room.
set -euo pipefail

env_name=$1
context=$2
repo=$3
builds=$4
read -r token || true
[ -n "$token" ] || { echo "the registration token is missing on stdin"; exit 1; }
[ "$(uname -m)" = x86_64 ] || { echo "the runners and Docker are installed for x86_64 only"; exit 1; }

docker_version=29.10.1
buildx_version=0.39.1
runner_version=2.338.2
# The CI users may not reach the metadata of the server (its user_data holds the k3s tokens) or the pod and service
# networks of k3s (its defaults): pull requests run there.
blocked="169.254.169.254/32 10.42.0.0/16 10.43.0.0/16"
ci=/opt/ci
path=$ci/docker:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

users=(ci-release)
release_labels=deploy-$env_name
if [ "$builds" = true ]; then
  users=(ci-checks ci-release)
  release_labels=$release_labels,release
fi

export DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1
# libatomic1 for the Node.js of setup-node.
packages=(uidmap slirp4netns libatomic1)
apt-get update -qq
apt-get install -y -qq --no-install-recommends "${packages[@]}" >/dev/null

# Docker from the static binaries, out of the PATH of the server: no Docker daemon as root next to k3s.
mkdir -p "$ci"
if [ "$(cat "$ci/docker/.version" 2>/dev/null)" != "$docker_version" ]; then
  tmp=$(mktemp -d)
  curl -fsSL "https://download.docker.com/linux/static/stable/x86_64/docker-$docker_version.tgz" | tar -xz -C "$tmp"
  curl -fsSL "https://download.docker.com/linux/static/stable/x86_64/docker-rootless-extras-$docker_version.tgz" |
    tar -xz -C "$tmp/docker" --strip-components=1
  echo "$docker_version" > "$tmp/docker/.version"
  rm -rf "$ci/docker"
  mv "$tmp/docker" "$ci/docker"
  rm -rf "$tmp"
fi
plugins=/usr/local/lib/docker/cli-plugins
if ! "$plugins/docker-buildx" version 2>/dev/null | grep -q " v$buildx_version "; then
  mkdir -p "$plugins"
  curl -fsSL -o "$plugins/docker-buildx" \
    "https://github.com/docker/buildx/releases/download/v$buildx_version/buildx-v$buildx_version.linux-amd64"
  chmod 755 "$plugins/docker-buildx"
fi

# Ubuntu limits user namespaces, and rootless Docker needs them.
cat > /etc/apparmor.d/ci-userns <<EOF
abi <abi/4.0>,
include <tunables/global>

profile ci-rootlesskit $ci/docker/rootlesskit flags=(unconfined) {
  userns,
}
EOF
apparmor_parser -r /etc/apparmor.d/ci-userns

cat > "$ci/firewall.sh" <<EOF
#!/bin/sh
set -eu
for net in $blocked; do
  iptables -C OUTPUT -m owner --gid-owner ci --suppl-groups -d "\$net" -j REJECT 2>/dev/null ||
    iptables -I OUTPUT -m owner --gid-owner ci --suppl-groups -d "\$net" -j REJECT
done
EOF
chmod 755 "$ci/firewall.sh"

# The job started hook of ci-release: a job of any other ref fails before its first step.
cat > "$ci/trusted-ref.sh" <<'EOF'
#!/bin/sh
case "$GITHUB_EVENT_NAME:$GITHUB_REF" in
  push:refs/heads/main | push:refs/tags/v* | workflow_dispatch:refs/heads/main | workflow_dispatch:refs/tags/v*) ;;
  *) echo "this runner takes only pushes and manual runs of main and v* tags, not $GITHUB_EVENT_NAME of $GITHUB_REF"; exit 1 ;;
esac
EOF
chmod 755 "$ci/trusted-ref.sh"

units=/etc/systemd/system
# CI may take half of the CPUs and 3/8 of the memory: 2 CPUs and 3 GB of a server with 4 and 8 GB.
mem_mb=$(($(awk '/^MemTotal:/ {print $2}' /proc/meminfo) * 3 / 8 / 1024))
cat > "$units/ci.slice" <<EOF
[Unit]
Description=The CI runners, limited so the builds leave the pods room

[Slice]
CPUQuota=$(($(nproc) * 50))%
CPUWeight=20
IOWeight=20
MemoryHigh=$((mem_mb * 85 / 100))M
MemoryMax=${mem_mb}M
EOF

cat > "$units/ci-firewall.service" <<EOF
[Unit]
Description=Keep the CI users away from the metadata and the cluster networks

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=$ci/firewall.sh

[Install]
WantedBy=multi-user.target
EOF

cat > "$units/ci-docker@.service" <<EOF
[Unit]
Description=Rootless Docker of the CI user %i
After=network-online.target ci-firewall.service
Wants=network-online.target
Requires=ci-firewall.service

[Service]
Slice=ci.slice
User=%i
RuntimeDirectory=%i
RuntimeDirectoryMode=0700
Environment=XDG_RUNTIME_DIR=/run/%i
Environment=PATH=$path
ExecStart=$ci/docker/dockerd-rootless.sh
Type=notify
NotifyAccess=all
Delegate=yes
KillMode=mixed
Restart=always
RestartSec=2
LimitNOFILE=infinity
LimitNPROC=infinity
TasksMax=infinity
EOF

cat > "$units/ci-runner@.service" <<EOF
[Unit]
Description=GitHub Actions runner of the CI user %i
After=ci-docker@%i.service
Requires=ci-docker@%i.service

[Service]
Slice=ci.slice
User=%i
WorkingDirectory=/home/%i/runner
Environment=DOCKER_HOST=unix:///run/%i/docker.sock
Environment=TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/run/%i/docker.sock
ExecStart=/home/%i/runner/runsvc.sh
KillMode=process
KillSignal=SIGTERM
TimeoutStopSec=5min
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

cat > "$units/ci-prune@.service" <<EOF
[Unit]
Description=Remove what Docker of the CI user %i has not used for a day
After=ci-docker@%i.service
Requisite=ci-docker@%i.service

[Service]
Type=oneshot
Slice=ci.slice
User=%i
Environment=DOCKER_HOST=unix:///run/%i/docker.sock
ExecStart=$ci/docker/docker system prune --all --force --filter until=24h
ExecStart=$ci/docker/docker volume prune --all --force
EOF

cat > "$units/ci-prune@.timer" <<'EOF'
[Unit]
Description=Daily Docker cleanup of the CI user %i

[Timer]
OnCalendar=daily
RandomizedDelaySec=1h
Persistent=true

[Install]
WantedBy=timers.target
EOF

mkdir -p "$units/ci-runner@ci-release.service.d"
cat > "$units/ci-runner@ci-release.service.d/trusted-ref.conf" <<EOF
[Service]
Environment=ACTIONS_RUNNER_HOOK_JOB_STARTED=$ci/trusted-ref.sh
EOF

getent group ci >/dev/null || groupadd --system ci
systemctl daemon-reload
systemctl enable -q ci-firewall.service
systemctl restart ci-firewall.service

for user in "${users[@]}"; do
  id "$user" >/dev/null 2>&1 || useradd --create-home --shell /usr/sbin/nologin "$user"
  usermod -aG ci "$user"
  chmod 700 "/home/$user"
  if ! grep -q "^$user:" /etc/subuid || ! grep -q "^$user:" /etc/subgid; then
    echo "$user has no range in /etc/subuid or /etc/subgid, which rootless Docker needs"
    exit 1
  fi

  dir=/home/$user/runner
  systemctl stop "ci-runner@$user.service"
  if [ ! -x "$dir/config.sh" ]; then
    runuser -u "$user" -- mkdir -p "$dir"
    curl -fsSL "https://github.com/actions/runner/releases/download/v$runner_version/actions-runner-linux-x64-$runner_version.tar.gz" |
      runuser -u "$user" -- tar -xz -C "$dir"
  fi
  # It tries every libicu version it knows, so its output is shown only when it fails.
  out=$("$dir/bin/installdependencies.sh" 2>&1) || { echo "$out"; exit 1; }
  runuser -u "$user" -- cp "$dir/bin/runsvc.sh" "$dir/runsvc.sh"

  # Outside a login session there is no systemd of the user, so its containers stay in the cgroup of the daemon,
  # inside ci.slice.
  runuser -u "$user" -- mkdir -p "/home/$user/.config/docker"
  echo '{"exec-opts": ["native.cgroupdriver=cgroupfs"]}' | runuser -u "$user" -- tee "/home/$user/.config/docker/daemon.json" >/dev/null
  systemctl restart "ci-docker@$user.service"
  runuser -u "$user" -- env DOCKER_HOST="unix:///run/$user/docker.sock" "$ci/docker/docker" version >/dev/null

  # Registered again on every run, so a change of the labels reaches GitHub; the token stays out of any command line.
  labels=checks
  [ "$user" = ci-release ] && labels=$release_labels
  rm -f "$dir/.runner" "$dir/.credentials" "$dir/.credentials_rsaparams"
  (cd "$dir" && ACTIONS_RUNNER_INPUT_TOKEN=$token runuser -u "$user" -- ./config.sh --unattended --replace \
    --url "https://github.com/$repo" --name "$env_name-${user#ci-}" --labels "$labels" --work _work >/dev/null)
  # The PATH of the jobs, which config.sh has just set to its own.
  printf '%s\n' "$path" | runuser -u "$user" -- tee "$dir/.path" >/dev/null
done

# The deploy identity of ci-release. helmfile sync installs cluster wide parts (CRDs, ClusterRoles, kube-system), and
# Kubernetes lets nobody grant rights it lacks, so nothing narrower than cluster-admin can deploy.
k3s kubectl apply -f - >/dev/null <<'EOF'
apiVersion: v1
kind: ServiceAccount
metadata:
  name: ci-deploy
  namespace: kube-system
---
apiVersion: v1
kind: Secret
metadata:
  name: ci-deploy-token
  namespace: kube-system
  annotations:
    kubernetes.io/service-account.name: ci-deploy
type: kubernetes.io/service-account-token
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: ci-deploy
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cluster-admin
subjects:
  - kind: ServiceAccount
    name: ci-deploy
    namespace: kube-system
EOF
sa_token=""
for _ in $(seq 30); do
  sa_token=$(k3s kubectl -n kube-system get secret ci-deploy-token -o jsonpath='{.data.token}' | base64 -d)
  [ -n "$sa_token" ] && break
  sleep 1
done
[ -n "$sa_token" ] || { echo "the token of the ServiceAccount ci-deploy did not appear"; exit 1; }
ca=$(base64 -w0 /var/lib/rancher/k3s/server/tls/server-ca.crt)
install -d -m 700 -o ci-release -g ci-release /home/ci-release/.kube
(umask 077 && cat > /home/ci-release/.kube/config <<EOF
apiVersion: v1
kind: Config
clusters:
  - name: $context
    cluster:
      server: https://127.0.0.1:6443
      certificate-authority-data: $ca
users:
  - name: ci-deploy
    user:
      token: $sa_token
contexts:
  - name: $context
    context:
      cluster: $context
      user: ci-deploy
current-context: $context
EOF
)
chown ci-release:ci-release /home/ci-release/.kube/config

for user in "${users[@]}"; do
  systemctl enable -q --now "ci-prune@$user.timer"
  systemctl enable -q "ci-runner@$user.service"
  systemctl start "ci-runner@$user.service"
done
echo "runners of $env_name: ${users[*]}"
