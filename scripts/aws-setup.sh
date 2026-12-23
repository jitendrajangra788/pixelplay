#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/pixelplay"
REPO_URL="https://github.com/jitendrajangra788/pixelplay.git"
SERVER_IP="${1:-13.232.50.163}"
DB_NAME="pixelplay"
DB_USER="pixelplay"

echo "==> 1/7 Installing Node 20, PostgreSQL, Nginx, Git, PM2..."
sudo apt-get update -y
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
fi
sudo apt-get install -y nodejs git nginx postgresql postgresql-contrib openssl
sudo npm install -g pm2

echo "==> 2/7 Starting PostgreSQL & creating database..."
sudo systemctl enable --now postgresql

if [ -f "$APP_DIR/.env" ]; then
  echo "Existing .env found — keeping current database credentials."
else
  DB_PASS="$(openssl rand -hex 16)"
  AUTH_SECRET="$(openssl rand -base64 32 | tr -d '\n')"

  sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASS}';"
  sudo -u postgres psql -c "ALTER USER ${DB_USER} WITH PASSWORD '${DB_PASS}';"

  sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};"
fi

echo "==> 3/7 Cloning / updating repository in ${APP_DIR}..."
sudo mkdir -p "$APP_DIR"
sudo chown -R "$USER:$USER" "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git pull origin main
else
  git clone "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> 4/7 Writing .env..."
if [ ! -f "$APP_DIR/.env" ]; then
  cat > "$APP_DIR/.env" <<EOF
DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@127.0.0.1:5432/${DB_NAME}?schema=public"
AUTH_SECRET="${AUTH_SECRET}"
ADMIN_EMAIL="a3iqpuzzle@gmail.com"
ADMIN_NAME="A3 IQ Puzzle Admin"
ADMIN_PASSWORD="Admin@12345"
NEXT_PUBLIC_SITE_URL="https://a3iqpuzzle.com"
EOF
  chmod 600 "$APP_DIR/.env"
fi

echo "==> 5/7 Installing dependencies, building & seeding..."
npm ci
npx prisma migrate deploy
npm run db:seed
npm run build

echo "==> 6/7 Starting app with PM2..."
pm2 delete pixelplay >/dev/null 2>&1 || true
pm2 start npm --name "pixelplay" -- start
pm2 save

echo "==> 7/7 Configuring Nginx on port 80..."
sudo tee /etc/nginx/sites-available/pixelplay >/dev/null <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name a3iqpuzzle.com www.a3iqpuzzle.com;

    client_max_body_size 64M;

    location /uploads/ {
        alias /var/www/pixelplay/public/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

mkdir -p "$APP_DIR/public/uploads"
sudo chmod o+x /var/www "$APP_DIR" "$APP_DIR/public" "$APP_DIR/public/uploads"

sudo ln -sf /etc/nginx/sites-available/pixelplay /etc/nginx/sites-enabled/pixelplay
sudo rm -f /etc/nginx/sites-enabled/default /etc/nginx/conf.d/default.conf
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

echo ""
echo "=============================================="
echo "  A3 IQ Puzzle is LIVE!"
echo "  Site : https://a3iqpuzzle.com  (server ${SERVER_IP})"
echo "  Admin: https://a3iqpuzzle.com/admin"
echo "  Login: a3iqpuzzle@gmail.com / Admin@12345"
echo "=============================================="
