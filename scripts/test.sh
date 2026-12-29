#!/usr/bin/env bash
# Bundles the tests with Vite (so "@/…" imports work) and runs them with Node's own test runner.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
npx vite build --ssr tests/rewards.test.ts --outDir "$OUT" --emptyOutDir --logLevel error
node --test "$OUT/rewards.test.js"
