#!/usr/bin/env bash
set -Eeuo pipefail

# AutoRadar one-click bootstrap for Ubuntu 22.04 on Hosting Russia.
# Safe to rerun: keeps /etc/autoradar.env and the SQLite database.
REPO="https://github.com/Dinosem777-png/autoradar-telegram-miniapp.git"
APP_DIR="/opt/autoradar"
ENV_FILE="/etc/autoradar.env"
SERVICE_FILE="/etc/systemd/system/autoradar.service"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "ERROR: run this installer as root."
  exit 1
fi

if ! grep -qi "ubuntu" /etc/os-release; then
  echo "ERROR: This installer is prepared for Ubuntu."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y git python3 python3-venv python3-pip nginx ufw openssl

if ! id autoradar >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin autoradar
fi

if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" fetch --depth 1 origin main
  git -C "$APP_DIR" reset --hard origin/main
else
  rm -rf "$APP_DIR"
  git clone --depth 1 "$REPO" "$APP_DIR"
fi

python3 -m venv "$APP_DIR/venv"
"$APP_DIR/venv/bin/pip" install --upgrade pip
"$APP_DIR/venv/bin/pip" install -r "$APP_DIR/requirements.txt"

install -d -o autoradar -g autoradar /var/lib/autoradar
if [[ ! -f "$ENV_FILE" ]]; then
  ADMIN_SECRET="$(openssl rand -hex 32)"
  cat > "$ENV_FILE" <<EOF
BOT_TOKEN=
ADMIN_TOKEN=$ADMIN_SECRET
DATABASE_PATH=/var/lib/autoradar/autoradar.sqlite3
EOF
  chmod 600 "$ENV_FILE"
fi

chown -R autoradar:autoradar "$APP_DIR" /var/lib/autoradar

cat > "$SERVICE_FILE" <<EOF
[Unit]
Description=AutoRadar API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=autoradar
Group=autoradar
WorkingDirectory=$APP_DIR
EnvironmentFile=$ENV_FILE
ExecStart=$APP_DIR/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/nginx/sites-available/autoradar <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    client_max_body_size 10m;
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

ln -sf /etc/nginx/sites-available/autoradar /etc/nginx/sites-enabled/autoradar
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl daemon-reload
systemctl enable --now autoradar
systemctl enable --now nginx
ufw allow OpenSSH >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true

echo
echo "=========================================="
echo "AutoRadar installed."
echo "API health check: http://SERVER_IP/health"
echo "Web app:          http://SERVER_IP/"
echo "App directory:    $APP_DIR"
echo "Config file:      $ENV_FILE"
echo "Database:         /var/lib/autoradar/autoradar.sqlite3"
echo "=========================================="
echo "NOTE: Demo listings are enabled. Telegram auth requires BOT_TOKEN."
