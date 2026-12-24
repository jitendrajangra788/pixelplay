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

  # Build beside the live `.next` so visitors keep getting the old build until
  # the new one is complete, then swap the directories and reload.
  rm -rf .next-build
  [ -d .next/cache ] && mkdir -p .next-build && cp -a .next/cache .next-build/cache

  if NEXT_DIST_DIR=.next-build npm run build; then
    # Tabs opened before this deploy still request the previous build's CSS/JS chunks.
    # next start only serves static files present at boot, so carry recent ones over before the reload.
    if [ -d .next/static ]; then
      (cd .next/static && find . -type f -mtime -7 -print0 | xargs -0 -r cp -a --parents --update=none -t "$APP_DIR/.next-build/static/")
    fi
    rm -rf .next-old
    [ -d .next ] && mv .next .next-old
    mv .next-build .next
    if pm2 reload pixelplay --update-env || pm2 restart pixelplay; then
      echo "==== deploy OK"
    else
      echo "==== reload FAILED — restoring previous build"
      rm -rf .next && mv .next-old .next
      pm2 restart pixelplay
    fi
  else
    echo "==== build FAILED — rolling back to ${LOCAL:0:7} (live build untouched)"
    rm -rf .next-build
    git reset --hard "$LOCAL"
    if [ -n "$LOCK_CHANGED" ]; then
      npm ci && pm2 restart pixelplay
    fi
  fi
} >>"$LOG" 2>&1
