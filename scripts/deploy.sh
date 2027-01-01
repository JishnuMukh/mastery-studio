#!/usr/bin/env bash
# Publishes Testerday to https://jishnumukh.github.io/testerday/ by committing a
# build to the gh-pages branch of the testerday repo.
# No force pushes: each deploy is a normal commit on top of gh-pages.
set -euo pipefail

REPO_NAME="testerday"
REPO_URL="https://github.com/JishnuMukh/${REPO_NAME}.git"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE="$(mktemp -d)"
OUT="$(mktemp -d)"
trap 'rm -rf "$SITE" "$OUT"' EXIT
AUTH=(-c credential.helper= -c 'credential.helper=!gh auth git-credential')
# Keep in step with src/app/router.tsx.
ROUTES=(today arena challenges mastery traps collection)

cd "$ROOT"
npm test
npx tsc -b
PAGES_BASE="/${REPO_NAME}/" npx vite build --outDir "$OUT" --emptyOutDir
# Every route gets a real file, so deep links and refreshes return 200. Anything
# else gets the app too, which shows its own "not found" page.
for r in "${ROUTES[@]}"; do
  mkdir -p "$OUT/$r"
  cp "$OUT/index.html" "$OUT/$r/index.html"
  cp "$OUT/index.html" "$OUT/$r.html"
done
cp "$OUT/index.html" "$OUT/404.html"
touch "$OUT/.nojekyll"

if [ -n "${BUILD_ONLY:-}" ]; then
  mkdir -p "$BUILD_ONLY"
  cp -R "$OUT"/. "$BUILD_ONLY"/
  echo "Built into $BUILD_ONLY (not published)."
  exit 0
fi

if [ -n "$(git "${AUTH[@]}" ls-remote "$REPO_URL" refs/heads/gh-pages)" ]; then
  git "${AUTH[@]}" clone -q --depth 1 --branch gh-pages "$REPO_URL" "$SITE"
else
  git init -q -b gh-pages "$SITE"
  git -C "$SITE" remote add origin "$REPO_URL"
fi
git -C "$SITE" config user.name "$(git config user.name)"
git -C "$SITE" config user.email "$(git config user.email)"

git -C "$SITE" rm -rfq --ignore-unmatch . >/dev/null
cp -R "$OUT"/. "$SITE"/
git -C "$SITE" add -A
if git -C "$SITE" diff --cached --quiet; then
  echo "No changes to deploy."
  exit 0
fi
git -C "$SITE" commit -qm "Deploy $(git rev-parse --short HEAD)"
git -C "$SITE" "${AUTH[@]}" push -q origin gh-pages
echo "Deployed to https://jishnumukh.github.io/${REPO_NAME}/"
