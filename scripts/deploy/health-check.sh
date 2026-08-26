#!/usr/bin/env bash
# デプロイ後の動作確認（コンテナ状態・HTTPS疎通・証明書有効期限）
# 使い方: scripts/deploy/health-check.sh
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars
require_vars DOMAIN

echo "==> コンテナの状態確認"
ssh_ec2 "cd /app && docker-compose ps"

echo "==> アプリの内部疎通確認"
ssh_ec2 "cd /app && docker-compose exec -T app wget -qO- http://localhost:3000/health"
echo ""

echo "==> HTTPSの疎通確認"
curl -I "https://$DOMAIN/"

echo "==> HTTPリダイレクトの確認（301が返ること）"
curl -I "http://$DOMAIN/"

echo "==> SSL証明書の有効期限確認"
echo | openssl s_client -connect "$DOMAIN:443" 2>/dev/null | openssl x509 -noout -dates
