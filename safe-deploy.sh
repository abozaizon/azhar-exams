#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(pwd)"
if [[ -f "$REPO_ROOT/deploy.sh" ]]; then
  chmod +x "$REPO_ROOT/deploy.sh"
  exec "$REPO_ROOT/deploy.sh" "$@"
fi
echo "[ERR] deploy.sh not found in $REPO_ROOT" >&2
exit 1
