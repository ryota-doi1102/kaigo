#!/usr/bin/env bash
# フロントエンドビルド成果物・docker-compose.ymlをEC2に転送する
# 使い方: scripts/deploy/sync-app-files.sh [--with-env]
#   --with-env: .env.production.example を EC2 の /app/.env として初回配置する
#               （通常デプロイでは稼働中の .env を上書きしないよう指定しない）
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars

WITH_ENV=false
if [ "${1:-}" = "--with-env" ]; then
  WITH_ENV=true
fi

if [ ! -d "$REPO_ROOT/frontend/dist" ]; then
  echo "エラー: $REPO_ROOT/frontend/dist が見つかりません。先に npm run build を実行してください。" >&2
  exit 1
fi

echo "==> EC2上の /app/frontend を削除（scpでのサブディレクトリ残存を防ぐため）"
ssh_ec2 "rm -rf /app/frontend"

echo "==> frontend/dist を転送"
scp_to_ec2 -r "$REPO_ROOT/frontend/dist" "/app/frontend"

echo "==> docker-compose.yml を転送"
scp_to_ec2 "$REPO_ROOT/docker-compose.yml" "/app/docker-compose.yml"

if [ "$WITH_ENV" = true ]; then
  echo "==> .env.production.example を /app/.env として転送"
  scp_to_ec2 "$REPO_ROOT/.env.production.example" "/app/.env"
  echo ""
  echo "==> EC2にSSHして以下を実行してください:"
  echo "    vi /app/.env   # DATABASE_URL・JWT_SECRET等の実際の値を設定"
  echo "    chmod 600 /app/.env"
fi
