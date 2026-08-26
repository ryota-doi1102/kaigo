#!/usr/bin/env bash
# EC2セキュリティグループ（<APP_NAME>-sg）のインバウンドルールを
# 旧IPから新IPへ差し替える（SSH・HTTP・HTTPSの3ポートすべて）
# 使い方: scripts/deploy/update-ip-whitelist.sh <旧IP> <新IP>
#   例: scripts/deploy/update-ip-whitelist.sh 203.0.113.1 203.0.113.2
# nginx側のIPホワイトリスト（ALLOWED_IPS）も変わる場合は
# deploy.env を更新した上で render-nginx-conf.sh も再実行すること
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

OLD_IP="${1:-}"
NEW_IP="${2:-}"
if [ -z "$OLD_IP" ] || [ -z "$NEW_IP" ]; then
  echo "使い方: $0 <旧IP> <新IP>" >&2
  exit 1
fi

if [ -z "${SECURITY_GROUP_ID:-}" ]; then
  echo "エラー: deploy.env の SECURITY_GROUP_ID が未設定です。" >&2
  exit 1
fi

for port in 22 80 443; do
  echo "==> ポート $port: 旧IP ($OLD_IP) のルールを削除"
  aws ec2 revoke-security-group-ingress \
    --group-id "$SECURITY_GROUP_ID" \
    --protocol tcp --port "$port" --cidr "$OLD_IP/32" || true

  echo "==> ポート $port: 新IP ($NEW_IP) のルールを追加"
  aws ec2 authorize-security-group-ingress \
    --group-id "$SECURITY_GROUP_ID" \
    --protocol tcp --port "$port" --cidr "$NEW_IP/32"
done
