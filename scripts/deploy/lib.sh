#!/usr/bin/env bash
# scripts/deploy/*.sh から source して使う共通処理
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DEPLOY_ENV_FILE="$SCRIPT_DIR/deploy.env"

if [ ! -f "$DEPLOY_ENV_FILE" ]; then
  echo "エラー: $DEPLOY_ENV_FILE が見つかりません。" >&2
  echo "  cp scripts/deploy/deploy.env.example scripts/deploy/deploy.env" >&2
  echo "を実行して値を設定してください。" >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
source "$DEPLOY_ENV_FILE"
set +a

# 必須変数を検証する（各スクリプトが自分の使う変数を宣言して呼ぶ）
require_vars() {
  for v in "$@"; do
    if [ -z "${!v:-}" ]; then
      echo "エラー: $DEPLOY_ENV_FILE に $v が設定されていません。" >&2
      exit 1
    fi
  done
}

# 全スクリプト共通（ECRレジストリURIの組み立て・AWS CLIのプロファイルに必要）
require_vars APP_NAME AWS_REGION AWS_PROFILE AWS_ACCOUNT_ID ECR_REPO_NAME

# EC2へSSH/SCPするスクリプトが呼ぶ。
# ELASTIC_IP は初回デプロイの Step 7、SSH_KEY_PATH の鍵は Step 5-2 まで確定しないため、
# 共通チェックに含めない（Step 2 の build-and-push.sh を実行できるようにするため）
require_ssh_vars() {
  require_vars ELASTIC_IP SSH_KEY_PATH EC2_USER
}

export AWS_PROFILE
export AWS_DEFAULT_REGION="$AWS_REGION"

ECR_REGISTRY="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"

ssh_ec2() {
  # docker-compose.yml が ${APP_NAME} 等を変数展開できるよう、
  # deploy.env の値をリモートシェルの環境変数としてエクスポートしてから実行する
  local remote_cmd="export APP_NAME='$APP_NAME' AWS_REGION='$AWS_REGION' AWS_ACCOUNT_ID='$AWS_ACCOUNT_ID' ECR_REPO_NAME='$ECR_REPO_NAME'; $*"
  ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP" "$remote_cmd"
}

scp_to_ec2() {
  # 使い方: scp_to_ec2 <ローカルパス>... <リモートパス（"/app/..."。@host は自動付与）>
  # bash 3.2（macOSデフォルト）互換のため負のインデックスは使わない
  local n=$#
  local dest="${*: -1}"
  local srcs=("${@:1:$((n - 1))}")
  scp -i "$SSH_KEY_PATH" "${srcs[@]}" "$EC2_USER@$ELASTIC_IP:$dest"
}
