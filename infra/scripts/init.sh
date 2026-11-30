#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
common=$root/infra/deploy/environments/common.yaml

ask() {
  local var=$1 prompt=$2 value=${!1:-}
  if [ -z "$value" ]; then
    [ -t 0 ] || { echo "$var is not set and there is no terminal to ask" >&2; exit 1; }
    read -rp "$prompt: " value
  fi
  [ -n "$value" ] || { echo "$var must not be empty" >&2; exit 1; }
  printf '%s' "$value"
}

domain=$(sed -n 's/^domain: *//p' "$common")
if [ "$domain" = example.com ] || [ -n "${DOMAIN:-}" ]; then
  DOMAIN=$(ask DOMAIN "your domain (the hosts are dev.<domain> and prod.<domain>)")
  [[ $DOMAIN =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || { echo "$DOMAIN is not a lowercase domain like example.com" >&2; exit 1; }
  sed -i.bak "s|^domain: .*|domain: $DOMAIN|" "$common" && rm -f "$common.bak"
  echo "domain: $DOMAIN"
else
  echo "domain: $domain"
fi

placeholder="ssh-ed25519 REPLACE_WITH_YOUR_PUBLIC_KEY"
files=()
for file in "$root"/infra/terraform/envs/*.tfvars; do
  if grep -qF "$placeholder" "$file"; then files+=("$file"); fi
done
if [ ${#files[@]} -gt 0 ]; then
  SSH_KEY_FILE=${SSH_KEY_FILE:-}
  if [ -z "$SSH_KEY_FILE" ]; then
    for candidate in "$HOME/.ssh/id_ed25519.pub" "$HOME/.ssh/id_rsa.pub"; do
      [ -f "$candidate" ] && { SSH_KEY_FILE=$candidate; break; }
    done
  fi
  SSH_KEY_FILE=$(ask SSH_KEY_FILE "path of your SSH public key")
  [ -f "$SSH_KEY_FILE" ] || { echo "$SSH_KEY_FILE does not exist" >&2; exit 1; }
  ssh_key=$(awk 'NR==1{print $1" "$2}' "$SSH_KEY_FILE")
  [ -n "$ssh_key" ] || { echo "$SSH_KEY_FILE is empty" >&2; exit 1; }
  for file in "${files[@]}"; do
    content=$(cat "$file")
    printf '%s\n' "${content//"$placeholder"/$ssh_key}" > "$file"
    echo "ssh key: $(basename "$file")"
  done
else
  echo "ssh key: already set in every tfvars"
fi

echo "next: make env-file ENV=<env> and fill it in, make push REGISTRY=... TAG=..., make bootstrap ENV=<env> REGISTRY=... TAG=..."
