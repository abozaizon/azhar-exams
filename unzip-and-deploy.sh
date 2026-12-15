#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# unzip-and-deploy.sh
# Unzips a release archive into an isolated temp folder, flattens any wrapper
# directory, deletes all old repository files (preserving .git), configures
# GitHub Pages (.nojekyll + pages.yml), and pushes to main.
#
# Usage:
#   ./unzip-and-deploy.sh "azhar-exams-main (10).zip"
#   ./unzip-and-deploy.sh "azhar-exams-codespaces.zip"
#   ./unzip-and-deploy.sh              # auto-selects newest *.zip in current dir
#   ./unzip-and-deploy.sh --dry-run    # preview staged changes without pushing
# ==============================================================================

REPO_URL="https://github.com/abozaizon/azhar-exams.git"
BRANCH="main"
DRY_RUN=0
ZIP_ARG=""

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help)
      sed -n '4,16p' "$0"
      exit 0
      ;;
    *) ZIP_ARG="$arg" ;;
  esac
done

REPO_ROOT="$(pwd)"
if [[ "$REPO_ROOT" == "/" || ( -n "${HOME:-}" && "$REPO_ROOT" == "${HOME:-}" ) ]]; then
  echo "[ERROR] Refusing to run inside root (/) or HOME directory." >&2
  exit 1
fi

# 1. Locate target ZIP archive
if [[ -n "$ZIP_ARG" ]]; then
  if [[ ! -f "$ZIP_ARG" ]]; then
    echo "[ERROR] ZIP file not found: $ZIP_ARG" >&2
    exit 1
  fi
  ZIP_PATH="$(cd "$(dirname "$ZIP_ARG")" && pwd)/$(basename "$ZIP_ARG")"
else
  shopt -s nullglob
  ZIPS=("$REPO_ROOT"/*.zip)
  shopt -u nullglob
  if [[ "${#ZIPS[@]}" -eq 0 ]]; then
    echo "[ERROR] No .zip file specified and none found in $REPO_ROOT" >&2
    exit 1
  fi
  ZIP_PATH=""
  for z in "${ZIPS[@]}"; do
    if [[ "$(basename "$z")" != "azhar-exams-deploy-bash.zip" ]]; then
      if [[ -z "$ZIP_PATH" || "$z" -nt "$ZIP_PATH" ]]; then
        ZIP_PATH="$z"
      fi
    fi
  done
  [[ -z "$ZIP_PATH" ]] && ZIP_PATH="${ZIPS[0]}"
fi

echo "[INFO] Target ZIP package: $(basename "$ZIP_PATH")"

# 2. Extract ZIP into an isolated staging directory
STAGING_DIR="$(mktemp -d)"
trap 'rm -rf -- "$STAGING_DIR"' EXIT

if command -v unzip >/dev/null 2>&1; then
  unzip -q "$ZIP_PATH" -d "$STAGING_DIR"
elif command -v python3 >/dev/null 2>&1; then
  python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$ZIP_PATH" "$STAGING_DIR"
else
  echo "[ERROR] Neither 'unzip' nor 'python3' is installed." >&2
  exit 1
fi

rm -rf -- "$STAGING_DIR/__MACOSX"
find "$STAGING_DIR" -name ".DS_Store" -o -name "Thumbs.db" -delete 2>/dev/null || true

# Flatten single top-level wrapper directory (e.g., azhar-exams-main/ or azhar-exams-platform/)
shopt -s dotglob nullglob
TOP_ENTRIES=("$STAGING_DIR"/*)
shopt -u dotglob nullglob

CONTENT_DIR="$STAGING_DIR"
if [[ "${#TOP_ENTRIES[@]}" -eq 1 && -d "${TOP_ENTRIES[0]}" ]]; then
  echo "[INFO] Flattening wrapper directory: $(basename "${TOP_ENTRIES[0]}")"
  CONTENT_DIR="${TOP_ENTRIES[0]}"
fi

if [[ ! -f "$CONTENT_DIR/index.html" ]]; then
  echo "[ERROR] Aborting: index.html not found in extracted package." >&2
  exit 1
fi

# 3. Ensure Git repo and branch are ready
if [[ ! -d "$REPO_ROOT/.git" ]]; then
  echo "[INFO] Initializing Git repository on branch '$BRANCH'..."
  git init -b "$BRANCH"
  git remote add origin "$REPO_URL"
fi

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")"
if [[ "$CURRENT_BRANCH" != "$BRANCH" ]]; then
  git checkout -B "$BRANCH"
fi

# 4. Delete ALL old files and directories in the repo (preserving .git & source ZIP)
echo "[INFO] Purging all old files from repository..."
shopt -s dotglob nullglob
for entry in "$REPO_ROOT"/*; do
  name="$(basename "$entry")"
  if [[ "$name" == ".git" || "$entry" == "$ZIP_PATH" ]]; then
    continue
  fi
  rm -rf -- "$entry"
done
shopt -u dotglob nullglob

# 5. Copy clean new files to repository root
echo "[INFO] Installing new files into repository root..."
shopt -s dotglob nullglob
cp -R "$CONTENT_DIR"/* "$REPO_ROOT"/
shopt -u dotglob nullglob

if [[ "$(dirname "$ZIP_PATH")" == "$REPO_ROOT" ]]; then
  rm -f -- "$ZIP_PATH"
fi

# 6. Configure GitHub Pages static deployment (.nojekyll + pages.yml)
touch "$REPO_ROOT/.nojekyll"
mkdir -p "$REPO_ROOT/.github/workflows"
rm -f -- "$REPO_ROOT/.github/workflows/deploy.yml"

cat > "$REPO_ROOT/.github/workflows/pages.yml" <<'YAML'
name: Deploy Azhar Exams Portal to GitHub Pages

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Setup Pages
        uses: actions/configure-pages@v5
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: "."
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
YAML

# 7. Stage additions, updates, and deletions, then commit and push
git add -A

if git diff --cached --quiet; then
  echo "[INFO] No changes detected; repository is already up to date."
  exit 0
fi

echo "[INFO] Changes staged for deployment:"
git status --short

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "[DRY-RUN] Complete. Review changes above; no commit or push was executed."
  exit 0
fi

git commit -m "Deploy clean release ($(date '+%Y-%m-%d %H:%M:%S'))"
git push -u origin "$BRANCH"

echo "[SUCCESS] Deployed cleanly to https://abozaizon.github.io/azhar-exams/"
