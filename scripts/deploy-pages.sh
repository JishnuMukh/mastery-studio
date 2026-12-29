#!/usr/bin/env bash
# Builds the site for GitHub Pages and commits it to the gh-pages branch.
# No force pushes: each deploy is a normal commit on top of gh-pages.
set -euo pipefail

REPO_NAME="${REPO_NAME:-mastery-studio}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORKTREE="$(mktemp -d)"
GIT=(git -C "$ROOT" -c credential.helper= -c 'credential.helper=!gh auth git-credential')

cd "$ROOT"
# This publishes to the site root, which is version A. From any other branch it
# would replace A with something else; version B has its own scripts/deploy-b.sh.
if [ "$(git branch --show-current)" != "main" ]; then
  echo "Version A is deployed from main. For version B run: npm run deploy:b" >&2
  exit 1
fi
PAGES_BASE="/${REPO_NAME}/" npm run build
cp dist/index.html dist/404.html   # SPA fallback so deep links like /arena load the app
touch dist/.nojekyll

if "${GIT[@]}" fetch origin gh-pages 2>/dev/null; then
  git worktree add -B gh-pages "$WORKTREE" origin/gh-pages
else
  git worktree add --detach "$WORKTREE"
  git -C "$WORKTREE" checkout --orphan gh-pages
fi
trap 'git worktree remove --force "$WORKTREE" >/dev/null 2>&1 || true' EXIT

git -C "$WORKTREE" rm -rfq --ignore-unmatch . ':!b' >/dev/null   # b/ belongs to version B
cp -R dist/. "$WORKTREE"/
git -C "$WORKTREE" add -A
if git -C "$WORKTREE" diff --cached --quiet; then
  echo "No changes to deploy."
  exit 0
fi
git -C "$WORKTREE" commit -qm "Deploy $(git rev-parse --short HEAD)"
git -C "$WORKTREE" -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin gh-pages
echo "Deployed to https://$(gh api user --jq .login | tr '[:upper:]' '[:lower:]').github.io/${REPO_NAME}/"
