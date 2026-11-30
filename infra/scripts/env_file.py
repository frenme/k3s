"""Create infra/deploy/environments/<env>.env: new passwords, the CORS origin of the env, empty third-party keys."""

import os
import secrets
import sys
from pathlib import Path

import yaml

ENVIRONMENTS = Path(__file__).resolve().parents[1] / "deploy" / "environments"


def generated(origin: str) -> dict[str, str]:
    return {
        "DB_SECRET": secrets.token_hex(24),
        "REDIS_PASSWORD": secrets.token_hex(24),
        "GRAFANA_PASSWORD": secrets.token_hex(24),
        "JWT_SECRET": secrets.token_hex(32),
        "CORS_ORIGINS": origin,
    }


def main() -> None:
    if len(sys.argv) != 2 or sys.argv[1] not in ("dev", "prod"):
        sys.exit("usage: env_file.py dev|prod")
    env = sys.argv[1]
    target = ENVIRONMENTS / f"{env}.env"
    if target.exists() and os.environ.get("FORCE") != "1":
        sys.exit(f"{target} exists, FORCE=1 replaces it with new passwords")

    common = yaml.safe_load((ENVIRONMENTS / "common.yaml").read_text())
    settings = yaml.safe_load((ENVIRONMENTS / f"{env}.yaml").read_text())
    # The same rule as the ingress host in values/derived/app.yaml.gotmpl.
    host = settings.get("host")
    if not host and settings.get("subdomain"):
        host = f"{settings['subdomain']}.{common['domain']}"
    if not host:
        sys.exit(f"set host or subdomain in {env}.yaml")

    keys = list(common["infraEnv"])
    for app in common["apps"].values():
        keys += app.get("env", []) + app.get("secretEnv", [])
    # The API is on the env host; the web apps are on the domain in prod and next to the API in dev.
    values = generated(f"https://{common['domain']}" if env == "prod" else f"https://{host}")
    lines = [f"{key}={values.get(key, '')}\n" for key in dict.fromkeys(keys)]

    os.umask(0o077)
    tmp = target.with_suffix(".env.tmp")
    tmp.write_text("".join(lines))
    tmp.replace(target)
    print(f"created {target}, keep a copy in a password manager")
    print(f"fill in the empty values (HCLOUD_TOKEN, CLOUDFLARE_API_TOKEN, S3_*, REGISTRY_* ... as you need them), then: make seal ENV={env}")


if __name__ == "__main__":
    main()
