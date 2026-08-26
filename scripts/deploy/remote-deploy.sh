#!/usr/bin/env bash
# EC2上で新しいイメージをpullしてappコンテナを再起動する
# 使い方: scripts/deploy/remote-deploy.sh
# 事前に build-and-push.sh でECRにpush済みであること
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
require_ssh_vars

echo "==> EC2上でECRログイン・pull・再起動"
ssh_ec2 "aws ecr get-login-password --region '$AWS_REGION' \
    | docker login --username AWS --password-stdin '$ECR_REGISTRY' \
  && cd /app \
  && docker-compose pull \
  && docker-compose up -d --force-recreate app"

echo "==> 起動状態を確認"
ssh_ec2 "cd /app && docker-compose ps"
