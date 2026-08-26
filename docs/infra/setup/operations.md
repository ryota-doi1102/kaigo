# 運用手順 — 通常デプロイ・ロールバック・トラブルシューティング

← [手順書トップ](./overview.md)

---

## 通常デプロイ手順（更新時）

アプリのコードを更新してEC2に反映する手順。

**作業場所：ローカル**

```bash
# 1. フロントエンドをビルド（変更がある場合）
npm run build   # frontend/dist/ が生成される

# 2. バックエンドイメージをビルド・ECRへpush
./scripts/deploy/build-and-push.sh

# 3. EC2にファイルを転送（フロントエンドビルド・docker-compose.yml）
./scripts/deploy/sync-app-files.sh

# 4. EC2上でpull・コンテナ再起動
./scripts/deploy/remote-deploy.sh
```

DBスキーマの変更を伴う場合は、EC2にSSH接続してマイグレーションを実行する。

```bash
source scripts/deploy/deploy.env
ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP" \
  "export APP_NAME='$APP_NAME' AWS_REGION='$AWS_REGION' AWS_ACCOUNT_ID='$AWS_ACCOUNT_ID' ECR_REPO_NAME='$ECR_REPO_NAME'; \
   cd /app && docker-compose exec app node backend/dist/backend/src/db/migrate.js"
```

**動作確認**

```bash
./scripts/deploy/health-check.sh
```

---

## ロールバック手順

デプロイ後に問題が発生した場合、前バージョンのイメージに戻す。

### 前バージョンのイメージを確認

```bash
source scripts/deploy/deploy.env
aws ecr describe-images \
  --repository-name "$ECR_REPO_NAME" \
  --query 'sort_by(imageDetails,&imagePushedAt)[*].[imageTags[0],imagePushedAt]' \
  --output table \
  --region "$AWS_REGION"
```

### バージョンタグ運用（推奨）

デプロイ時に `latest` に加えてバージョンタグも付与しておくと、ロールバックが簡単になる。

```bash
# latest に加えて v1.0.1 タグでもpushする
./scripts/deploy/build-and-push.sh v1.0.1
```

### 前バージョンに戻す

```bash
./scripts/deploy/rollback.sh v1.0.0
```

EC2上で `docker-compose.yml` のイメージタグを書き換え、pull・再起動する。確認後、元に戻すには：

```bash
./scripts/deploy/rollback.sh latest
```

> **注意**: `rollback.sh` はEC2上の `/app/docker-compose.yml` を直接書き換える。その後に通常デプロイ手順の 3（`sync-app-files.sh`）を実行するとリポジトリ版で上書きされ、イメージタグは `:latest` に戻る。ロールバック状態を保ったままフロントエンドだけ更新したい場合は、`sync-app-files.sh` の実行後に再度 `./scripts/deploy/rollback.sh <タグ>` を実行する。

---

## トラブルシューティング

> 以下の `docker-compose` コマンドを EC2 上で手動実行する場合は、先に `export APP_NAME=… AWS_REGION=… AWS_ACCOUNT_ID=… ECR_REPO_NAME=…` を実行する。`docker-compose.yml` がこれらを参照するため、未設定だと変数未展開の警告が出る（`ps`・`exec`・`logs` は動作する）。スクリプト経由（`scripts/deploy/*.sh`）なら `lib.sh` の `ssh_ec2()` が自動で設定する。

### コンテナが起動しない

```bash
docker-compose logs app
docker-compose logs nginx
```

### 502 Bad Gateway

```bash
# appコンテナの状態確認
docker-compose ps

# appコンテナのログ確認
docker-compose logs app

# 内部疎通確認
docker-compose exec nginx wget -qO- http://app:3000/health
```

### SSL証明書の取得に失敗する

証明書検証はDNS-01方式（`--dns-route53`）のため、**ポート80の到達性は原因にならない**。ポート80はIPホワイトリスト運用で外部から塞がっているのが正常な状態。

**作業場所：ローカル**

```bash
source scripts/deploy/deploy.env

# Aレコード（Step 8）が引けているか確認
dig "$DOMAIN" A +short
```

**作業場所：EC2（SSH接続）**

```bash
# IAMロールが効いていること（DNS-01はRoute 53への書き込み権限が必要）
aws sts get-caller-identity

# 更新のシミュレーション（実際の証明書を消費せずDNS-01チャレンジを検証する）
sudo certbot renew --dry-run
```

失敗する場合は以下を確認する。

- IAMロール `<APP_NAME>-ec2-role` に `certbot-dns-route53-policy` がアタッチされているか（[Step 1-3](./initial-deploy-aws.md#1-3-カスタムインラインポリシーの作成)）
- そのポリシーの `<HOSTED_ZONE_ID>` が `<DOMAIN>` のベースドメインのホストゾーンIDと一致しているか
- `python3-certbot-dns-route53` がインストール済みか（[Step 9-3](./initial-deploy-ec2.md#9-3-certbotのインストール)）

### ECRからpullできない

以下はEC2上（SSH接続後）で実行する。`deploy.env` はEC2上には無いため、アカウントIDはIAMロールから動的に取得する。

```bash
# IAMロールの確認
aws sts get-caller-identity

# ECRへ再ログイン
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
aws ecr get-login-password --region ap-northeast-1 \
  | docker login --username AWS --password-stdin \
    "$ACCOUNT_ID.dkr.ecr.ap-northeast-1.amazonaws.com"
```

### IPを変更したい

```bash
./scripts/deploy/update-ip-whitelist.sh 旧IP 新IP
```

`<APP_NAME>-sg` のポート22・80・443すべてのインバウンドルールを旧IPから新IPへ差し替える（`deploy.env` の `SECURITY_GROUP_ID` を使用）。nginx側の `ALLOWED_IPS` も変わる場合は `deploy.env` を更新した上で `./scripts/deploy/render-nginx-conf.sh` も再実行する。
