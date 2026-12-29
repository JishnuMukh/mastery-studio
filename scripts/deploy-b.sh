#!/usr/bin/env bash
# Publishes version B to <site>/b/ on the gh-pages branch.
# Version A lives at the site root and is never touched: this script only
# replaces the b/ folder, and stops if anything outside it would change.
# No force pushes: each deploy is a normal commit on top of gh-pages.
set -euo pipefail

REPO_NAME="${REPO_NAME:-mastery-studio}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORKTREE="$(mktemp -d)"
OUT="$(mktemp -d)"
AUTH=(-c credential.helper= -c 'credential.helper=!gh auth git-credential')
# Keep in step with src/app/router.tsx.
ROUTES=(today arena challenges mastery traps collection)

cd "$ROOT"
npm test
npx tsc -b
PAGES_BASE="/${REPO_NAME}/b/" npx vite build --outDir "$OUT" --emptyOutDir
# The site has one 404 page and it belongs to version A, so every B route gets
# a real file. That keeps deep links and refreshes working.
for r in "${ROUTES[@]}"; do
  mkdir -p "$OUT/$r"
  cp "$OUT/index.html" "$OUT/$r/index.html"
  cp "$OUT/index.html" "$OUT/$r.html"
done

git "${AUTH[@]}" fetch origin gh-pages
git worktree add --detach "$WORKTREE" origin/gh-pages
trap 'git worktree remove --force "$WORKTREE" >/dev/null 2>&1 || true; rm -rf "$OUT"' EXIT

git -C "$WORKTREE" rm -rfq --ignore-unmatch b >/dev/null
mkdir -p "$WORKTREE/b"
cp -R "$OUT"/. "$WORKTREE/b/"
git -C "$WORKTREE" add -A
if git -C "$WORKTREE" diff --cached --quiet; then
  echo "No changes to deploy."
  exit 0
fi
if git -C "$WORKTREE" diff --cached --name-only | grep -qv '^b/'; then
  echo "Refusing to deploy: files outside b/ would change." >&2
  exit 1
fi
git -C "$WORKTREE" commit -qm "Deploy version B $(git rev-parse --short HEAD)"
git -C "$WORKTREE" "${AUTH[@]}" push origin HEAD:gh-pages
echo "Deployed version B to https://$(gh api user --jq .login | tr '[:upper:]' '[:lower:]').github.io/${REPO_NAME}/b/"
