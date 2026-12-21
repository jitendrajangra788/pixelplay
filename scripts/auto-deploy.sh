#!/usr/bin/env bash
# Pulls origin/main and redeploys when it changed. Run by cron every 2 minutes.
set -uo pipefail

export PATH="/usr/local/bin:/usr/bin:/bin:$PATH"
APP_DIR="/var/www/pixelplay"
LOG="$APP_DIR/logs/deploy.log"
mkdir -p "$APP_DIR/logs"

exec 9>"$APP_DIR/logs/deploy.lock"
flock -n 9 || exit 0

cd "$APP_DIR" || exit 1
git fetch --quiet origin main || exit 0

LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/main)"
[ "$LOCAL" = "$REMOTE" ] && exit 0

{
  echo "==== $(date '+%F %T') deploying ${REMOTE:0:7} (was ${LOCAL:0:7})"
  LOCK_CHANGED="$(git diff --name-only "$LOCAL" "$REMOTE" -- package-lock.json)"
  git reset --hard "$REMOTE"

  if [ -n "$LOCK_CHANGED" ]; then
    npm ci || { echo "npm ci failed"; }
  fi

  if npm run build; then
    pm2 reload pixelplay --update-env || pm2 restart pixelplay
    echo "==== deploy OK"
  else
    echo "==== build FAILED — rolling back to ${LOCAL:0:7}"
    git reset --hard "$LOCAL"
    [ -n "$LOCK_CHANGED" ] && npm ci
    npm run build && pm2 restart pixelplay
  fi
} >>"$LOG" 2>&1
