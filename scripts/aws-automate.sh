#!/usr/bin/env bash
# One-time: turns on every server automation for A3 IQ Puzzle.
set -euo pipefail

APP_DIR="/var/www/pixelplay"
BACKUP_DIR="$HOME/backups"

cd "$APP_DIR"
git fetch origin main && git reset --hard origin/main
chmod +x scripts/auto-deploy.sh
mkdir -p "$APP_DIR/logs" "$BACKUP_DIR"

echo "==> 0/6 Building latest code"
npm ci
npm run build

echo "==> 1/6 PM2: auto-start on reboot + memory guard"
pm2 delete pixelplay >/dev/null 2>&1 || true
pm2 start npm --name pixelplay --max-memory-restart 800M -- start
pm2 save
sudo env PATH="$PATH:/usr/bin" pm2 startup systemd -u "$USER" --hp "$HOME" >/dev/null
pm2 save

echo "==> 2/6 PM2 log rotation"
pm2 install pm2-logrotate >/dev/null
pm2 set pm2-logrotate:max_size 10M >/dev/null
pm2 set pm2-logrotate:retain 7 >/dev/null
pm2 set pm2-logrotate:compress true >/dev/null

echo "==> 3/6 Daily database backup script"
cat > "$HOME/backup-db.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
URL="$(grep '^DATABASE_URL=' /var/www/pixelplay/.env | cut -d= -f2- | tr -d '"')"
URL="${URL%%\?*}"
mkdir -p "$HOME/backups"
pg_dump "$URL" | gzip > "$HOME/backups/pixelplay-$(date +%F).sql.gz"
find "$HOME/backups" -name 'pixelplay-*.sql.gz' -mtime +7 -delete
EOF
chmod +x "$HOME/backup-db.sh"

echo "==> 4/6 Cron jobs (auto-deploy, backup, health check)"
CRON_TMP="$(mktemp)"
crontab -l 2>/dev/null | grep -v -e auto-deploy.sh -e backup-db.sh -e 'pixelplay-health' > "$CRON_TMP" || true
cat >> "$CRON_TMP" <<EOF
*/2 * * * * $APP_DIR/scripts/auto-deploy.sh
30 2 * * * $HOME/backup-db.sh >> $APP_DIR/logs/backup.log 2>&1
*/5 * * * * flock -n $APP_DIR/logs/deploy.lock -c 'curl -fsS -m 20 -o /dev/null http://127.0.0.1:3000 || (PATH=/usr/bin:/bin pm2 restart pixelplay >> $APP_DIR/logs/health.log 2>&1)' # pixelplay-health
EOF
crontab "$CRON_TMP"
rm -f "$CRON_TMP"

echo "==> 5/6 Automatic security updates"
sudo apt-get install -y unattended-upgrades >/dev/null
echo 'APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";' | sudo tee /etc/apt/apt.conf.d/20auto-upgrades >/dev/null

echo "==> 6/6 SSL auto-renew check"
sudo systemctl enable --now certbot.timer >/dev/null 2>&1 || true
sudo certbot renew --dry-run >/dev/null 2>&1 && echo "SSL auto-renew OK" || echo "SSL dry-run skipped"

"$HOME/backup-db.sh" && echo "First backup saved in $BACKUP_DIR"

echo ""
echo "=============================================="
echo " Automation ON"
echo "  - git push to main -> live in ~3-5 min"
echo "  - deploy log : $APP_DIR/logs/deploy.log"
echo "  - backups    : $BACKUP_DIR (7 days)"
echo "=============================================="
