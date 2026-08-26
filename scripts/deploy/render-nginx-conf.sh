#!/usr/bin/env bash
# nginx.conf をローカルで生成し、EC2に転送・反映する
# 使い方: scripts/deploy/render-nginx-conf.sh
# ALLOWED_IPS（deploy.env・スペース区切り）が変わった場合の再実行にも使う
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars
require_vars DOMAIN WWW_DOMAIN

if [ -z "${ALLOWED_IPS:-}" ]; then
  echo "エラー: deploy.env の ALLOWED_IPS が未設定です（例: \"1.2.3.4 5.6.7.8\"）。" >&2
  echo "  curl ifconfig.me で自分のグローバルIPを確認して設定してください。" >&2
  exit 1
fi

mkdir -p "$REPO_ROOT/nginx"

ALLOW_LINES=""
for ip in $ALLOWED_IPS; do
  ALLOW_LINES="$ALLOW_LINES    allow $ip;
"
done

cat > "$REPO_ROOT/nginx/nginx.conf" <<EOF
server {
    listen 80;
    server_name $DOMAIN $WWW_DOMAIN;
    return 301 https://\$host\$request_uri;
}

server {
    listen 443 ssl;
    server_name $DOMAIN $WWW_DOMAIN;

    ssl_certificate     /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # IPホワイトリスト
$ALLOW_LINES    deny  all;

    # API・ヘルスチェック → バックエンド
    location /api/ {
        proxy_pass         http://app:3000;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }

    location /health {
        proxy_pass         http://app:3000;
        proxy_set_header   Host \$host;
    }

    # フロントエンド（React SPA）
    location / {
        root  /usr/share/nginx/html;
        index index.html;
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

echo "==> ローカルに $REPO_ROOT/nginx/nginx.conf を生成しました"

echo "==> EC2に転送"
ssh_ec2 "mkdir -p /app/nginx"
scp_to_ec2 "$REPO_ROOT/nginx/nginx.conf" "/app/nginx/nginx.conf"

echo "==> nginxコンテナを再作成して設定を反映"
# --no-deps: docker-compose.yml の depends_on: app につられてappコンテナまで
# 起動しようとしないようにする（初回セットアップ時はまだECRログイン前のため）
ssh_ec2 "cd /app && docker-compose up -d --no-deps --force-recreate nginx"
