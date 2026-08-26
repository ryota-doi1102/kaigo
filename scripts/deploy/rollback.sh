#!/usr/bin/env bash
# EC2上のappコンテナを指定バージョンのイメージにロールバックする
# 使い方: scripts/deploy/rollback.sh <バージョンタグ>
#   例: scripts/deploy/rollback.sh v1.0.0
# 元に戻すには: scripts/deploy/rollback.sh latest
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars

VERSION_TAG="${1:-}"
if [ -z "$VERSION_TAG" ]; then
  echo "使い方: $0 <バージョンタグ>" >&2
  echo "  例: $0 v1.0.0" >&2
  exit 1
fi

echo "==> docker-compose.yml のイメージタグを $VERSION_TAG に書き換えて再起動"
# docker-compose.yml の image はビルド時に ${ECR_REPO_NAME} 変数のまま保存されているため、
# タグ部分（:latest / :vX.X.X）のみをリテラルに置換する
ssh_ec2 "cd /app \
  && sed -i 's|:latest|:$VERSION_TAG|; s|:v[0-9][0-9.]*|:$VERSION_TAG|' docker-compose.yml \
  && docker-compose pull \
  && docker-compose up -d --force-recreate app"

echo "==> 起動状態を確認"
ssh_ec2 "cd /app && docker-compose ps"
