"""Seal infra/deploy/environments/<env>.env for the cluster of <env> into infra/deploy/sealed/<env>.yaml."""

import json
import os
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
SEALED = ROOT / "infra" / "deploy" / "sealed"
RELEASES = ("secrets", "monitoring-secrets")


def render(env: str) -> list[dict]:
    # seal=true makes helmfile read the plain env file; a flag, not an env var, so a shell never deploys it by mistake.
    cmd = ["helmfile", "-f", "infra/deploy/helmfile.yaml.gotmpl", "-e", env, "--state-values-set", "seal=true"]
    cmd += ["template", "--skip-deps"]
    for release in RELEASES:
        cmd += ["-l", f"name={release}"]
    run_env = {**os.environ, "REGISTRY": "seal.invalid", "TAG": "seal"}
    out = subprocess.run(cmd, check=False, cwd=ROOT, env=run_env, stdout=subprocess.PIPE, text=True)
    if out.returncode:
        sys.exit(out.returncode)
    return [doc for doc in yaml.safe_load_all(out.stdout) if doc]


def seal(secret: dict, cert: Path) -> dict:
    out = subprocess.run(
        ["kubeseal", "--cert", str(cert), "--format", "json", "--allow-empty-data"],
        check=False,
        input=json.dumps(secret),
        stdout=subprocess.PIPE,
        text=True,
    )
    if out.returncode:
        sys.exit(f"kubeseal failed for {secret['metadata']['namespace']}/{secret['metadata']['name']}")
    return json.loads(out.stdout)["spec"].get("encryptedData") or {}


def main() -> None:
    if len(sys.argv) != 2 or sys.argv[1] not in ("dev", "prod"):
        sys.exit("usage: seal.py dev|prod")
    env = sys.argv[1]
    cert = SEALED / f"{env}.pem"
    if not cert.is_file():
        sys.exit(f"infra/deploy/sealed/{env}.pem is missing: make seal-cert ENV={env}")

    config_maps: dict[str, dict] = {}
    sealed: dict[str, dict] = {}
    for doc in render(env):
        kind, meta = doc["kind"], doc["metadata"]
        if kind == "ConfigMap":
            config_maps.setdefault(meta["namespace"], {})[meta["name"]] = doc.get("data") or {}
        elif kind == "Secret":
            sealed.setdefault(meta["namespace"], {})[meta["name"]] = seal(doc, cert)
        else:
            sys.exit(f"unexpected {kind} {meta['name']} in the secrets releases")
    if not sealed:
        sys.exit("the secrets releases rendered no Secrets")

    target = SEALED / f"{env}.yaml"
    header = (
        f"# Written by make seal ENV={env} from infra/deploy/environments/{env}.env"
        f" for the cluster of {env}.pem, do not edit.\n"
    )
    generated = {"generated": {"configMaps": config_maps, "sealedSecrets": sealed}}
    body = yaml.safe_dump(generated, sort_keys=True, width=4096)
    tmp = target.with_suffix(".yaml.tmp")
    tmp.write_text(header + body)
    tmp.replace(target)
    count = sum(len(names) for names in sealed.values())
    print(f"sealed {count} secrets into infra/deploy/sealed/{env}.yaml, commit it with {env}.pem")


if __name__ == "__main__":
    main()
