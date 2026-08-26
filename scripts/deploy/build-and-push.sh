#!/usr/bin/env bash
# Dockerイメージをビルドし、ECRにpushする
# 使い方: scripts/deploy/build-and-push.sh [バージョンタグ]
#   例: scripts/deploy/build-and-push.sh v1.0.1
#       latest に加えて v1.0.1 タグでもpushされる（ロールバック用）
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

VERSION_TAG="${1:-}"

echo "==> ECRにログイン"
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$ECR_REGISTRY"

echo "==> Dockerイメージをビルド（--platform linux/arm64: t4g.microがARM64のため）"
docker build --platform linux/arm64 -t "$ECR_REPO_NAME" "$REPO_ROOT"

echo "==> タグ付け・push（latest）"
docker tag "$ECR_REPO_NAME:latest" "$ECR_REGISTRY/$ECR_REPO_NAME:latest"
docker push "$ECR_REGISTRY/$ECR_REPO_NAME:latest"

if [ -n "$VERSION_TAG" ]; then
  echo "==> タグ付け・push（$VERSION_TAG）"
  docker tag "$ECR_REPO_NAME:latest" "$ECR_REGISTRY/$ECR_REPO_NAME:$VERSION_TAG"
  docker push "$ECR_REGISTRY/$ECR_REPO_NAME:$VERSION_TAG"
fi
