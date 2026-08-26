#!/usr/bin/env bash
# EC2上でLet's EncryptのSSL証明書を取得し、自動更新のcronを登録する
# 使い方: scripts/deploy/issue-cert.sh
# 前提: Route 53のDNS伝播が完了していること（dig $DOMAIN で確認）
#       IAMロールに certbot-dns-route53-policy がアタッチ済みであること
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars
require_vars DOMAIN WWW_DOMAIN

if [ -z "${CERTBOT_EMAIL:-}" ]; then
  echo "エラー: deploy.env の CERTBOT_EMAIL が未設定です。" >&2
  exit 1
fi

echo "==> 証明書を取得（DNS-01方式。ポート80の開放不要・Nginxの停止も不要）"
ssh_ec2 "sudo certbot certonly --dns-route53 \
  -d '$DOMAIN' \
  -d '$WWW_DOMAIN' \
  --email '$CERTBOT_EMAIL' \
  --agree-tos \
  --non-interactive"

echo "==> 自動更新のcron登録"
ssh_ec2 'echo "0 3 * * * root certbot renew --quiet" | sudo tee /etc/cron.d/certbot-renew'

echo "==> 確認"
ssh_ec2 "sudo certbot certificates"
