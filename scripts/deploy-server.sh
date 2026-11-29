#!/usr/bin/env bash
set -euo pipefail

# Deploy the licence server (crates/cutlass-license-server) to Railway from
# this computer, and confirm from outside that it landed.
#
# Why from here and not on push: since the repo moved to ianiemeka14
# (2026-11-28) the Railway service has no GitHub source. The Railway login is
# linked to the Cutlass247 GitHub account, which Railway's repo picker can't
# use to see ianiemeka14/cutlass, and connecting the wrong repo instead once
# replaced the licence server with the landing page for an hour (no trials,
# no purchases). A disconnected source can't do that again.
#
# One-time setup:
#   npm install -g @railway/cli
#   railway login          (opens the browser)
#   railway link           (pick the Cutlass project, production, and the
#                           licence-server service: cutlass-production.up.railway.app)
#
# Never run `railway variables` where anyone can read the output: it prints
# the licence signing key, the admin token and the API keys.
#
# Usage: scripts/deploy-server.sh

URL="https://cutlass-production.up.railway.app"
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

# npm's `railway` shortcut can be broken in Git Bash: on this PC a global npm
# package named "node" puts a stub `node` beside the shortcuts, and they run
# that instead of the real one. PowerShell's shortcut works. Fall back to the
# program itself.
RAILWAY="railway"
if ! railway --version >/dev/null 2>&1; then
  RAILWAY="$(npm root -g 2>/dev/null)/@railway/cli/bin/railway.exe"
  [ -x "$RAILWAY" ] || {
    echo "Railway's command-line tool isn't installed: npm install -g @railway/cli" >&2
    exit 1
  }
fi
railway() { "$RAILWAY" "$@"; }

status="$(railway status 2>&1)" || {
  echo "Railway isn't signed in or linked here. Run: railway login, then railway link" >&2
  exit 1
}
echo "$status"
echo ""

# What runs must be a commit, or /health can't say what's running and nobody
# can tell later what a deploy contained.
if ! git diff --quiet HEAD -- crates Cargo.toml Cargo.lock .railway/railway.ts; then
  echo "The server's code has uncommitted changes. Commit them first." >&2
  exit 1
fi
sha="$(git rev-parse HEAD)"

health() { curl -fsS --max-time 20 "$URL/health?cb=$(date +%s%N)" 2>/dev/null || true; }
field() { python -c "import json,sys; print(json.load(sys.stdin)$1)" 2>/dev/null || echo "?"; }

echo "running now: $(health | field '["commit"]')"
echo "deploying:   $sha"
echo ""

echo "$sha" > .build-sha
trap 'rm -f .build-sha' EXIT

# Uploads this folder (minus .gitignore and .railwayignore), builds it with
# the Dockerfile set in Railway (declared in .railway/railway.ts), and
# streams the build until it's done.
railway up --ci

# The build finishing isn't the server answering: Railway health-checks the
# new deployment before switching traffic to it. Wait for the commit to show.
echo ""
echo "waiting for $URL to report $sha..."
for attempt in $(seq 1 30); do
  body="$(health)"
  if [ "$(printf '%s' "$body" | field '["commit"]')" = "$sha" ]; then
    on_volume="$(printf '%s' "$body" | field '["db_on_volume"]')"
    echo "OK  live: $(printf '%s' "$body" | field '["version"]') at ${sha:0:7}, database on the volume: $on_volume"
    if [ "$on_volume" != "True" ]; then
      echo "FAIL  the database is NOT on the persistent volume. The next deploy would wipe every licence." >&2
      exit 1
    fi
    exit 0
  fi
  sleep 10
done
echo "FAIL  $URL still isn't reporting $sha after five minutes." >&2
echo "      What it answers: $(health | head -c 300)" >&2
echo "      Check the deployment in Railway's dashboard. If the site answers with an empty" >&2
echo "      /health, the wrong thing is deployed: Deployments -> last good one -> Rollback." >&2
exit 1
