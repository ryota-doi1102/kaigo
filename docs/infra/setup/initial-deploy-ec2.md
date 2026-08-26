# 初回デプロイ手順 — EC2内環境構築・アプリ起動（Step 9〜12）

← [AWSリソース作成](./initial-deploy-aws.md) | [手順書トップ](./overview.md)

---

## Step 9: EC2内環境構築

**作業場所：ローカル → EC2（SSH接続）**

初回のみ：`cp scripts/deploy/deploy.env.example scripts/deploy/deploy.env` して値を埋める（Elastic IP・ドメイン等）。以降のStepではこのファイルを使うスクリプト（`scripts/deploy/*.sh`）を呼び出す。

```bash
source scripts/deploy/deploy.env
ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP"
```

### 9-1. Dockerのインストール

```bash
sudo apt update -y
sudo apt install -y docker.io
sudo systemctl enable --now docker
sudo usermod -aG docker ubuntu

# 再ログインしてグループを反映
exit
```

```bash
# ローカルで再度
source scripts/deploy/deploy.env
ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP"
```

### 9-2. Docker Composeのインストール

```bash
sudo curl -L \
  "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
  -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 9-3. Certbotのインストール

セキュリティグループでHTTP/HTTPSをホワイトリスト運用しているため（[Step 5-1](./initial-deploy-aws.md#5-1-セキュリティグループの作成)）、証明書検証はポート80を使うHTTP-01方式ではなく、Route 53のDNSレコードで検証するDNS-01方式を使う。`certbot-dns-route53` プラグインを追加でインストールする。

```bash
sudo apt install -y certbot python3-certbot-dns-route53
```

### 9-4. AWS CLIのインストール

Ubuntu Server AMIにはAWS CLIがプリインストールされていないため、手動でインストールする（t4g はARM64のため aarch64版を使用）。

```bash
sudo apt install -y unzip
curl "https://awscli.amazonaws.com/awscli-exe-linux-aarch64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
rm -rf awscliv2.zip aws
```

### 9-5. アプリディレクトリの作成

```bash
sudo mkdir -p /app/nginx
sudo chown -R ubuntu:ubuntu /app
```

**✅ 確認**

```bash
docker --version
docker-compose --version
certbot --version
aws sts get-caller-identity   # IAMロールが効いているか確認
```

---

## Step 10: SSL証明書取得

**作業場所：ローカル**（ローカルからSSH経由でEC2上のcertbotを実行する）

> Step 8のDNS伝播が完了していること（`source scripts/deploy/deploy.env && dig "$DOMAIN"`で確認）
> Step 1-3で `certbot-dns-route53-policy` をアタッチ済みであること（IAMロール経由でRoute 53にDNSレコードを書き込むため、アクセスキーの発行・設定は不要）

```bash
./scripts/deploy/issue-cert.sh
```

DNS-01方式（ポート80の開放不要・Nginxの停止も不要）で証明書を取得し、自動更新のcronを登録する。内容は [scripts/deploy/issue-cert.sh](../../../scripts/deploy/issue-cert.sh) を参照。

**✅ 確認**

```bash
source scripts/deploy/deploy.env
ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP" "sudo certbot renew --dry-run"
# → "Congratulations, all simulated renewals succeeded" と表示されること
```

---

## Step 11: アプリ起動

**作業場所：ローカル → EC2（SSH接続）**（サブ節ごとに記載）

### 11-0. ファイルのビルドとEC2への転送

**作業場所：ローカル**

```bash
# フロントエンドをプロダクションビルド
npm run build   # frontend/dist/ が生成される

# EC2に転送（フロントエンドビルド・docker-compose.yml・.env）
./scripts/deploy/sync-app-files.sh --with-env
# → EC2 上で vi /app/.env を開いて実際の値（DB エンドポイント・GATEKEEPER_* 等）を設定する
```

`/app/frontend` が既に存在する状態で `scp -r frontend/dist` すると `/app/frontend/dist/` というサブディレクトリができて古いファイルが残ってしまうため、スクリプトは転送前に一旦削除してから転送する（本手順を再実行する場合の保険）。内容は [scripts/deploy/sync-app-files.sh](../../../scripts/deploy/sync-app-files.sh) を参照。

### 11-1. Nginx設定ファイルの作成

**作業場所：ローカル**（`deploy.env` の `ALLOWED_IPS` に自分のグローバルIPを設定した上で実行）

```bash
./scripts/deploy/render-nginx-conf.sh
```

`deploy.env` の `DOMAIN`・`WWW_DOMAIN`・`ALLOWED_IPS`（`curl ifconfig.me` で確認した実際のグローバルIP。スペース区切りで複数指定可）からnginx.confをローカルで生成し、EC2に転送してnginxコンテナに反映する。`ALLOWED_IPS` が未設定のまま実行するとエラーで停止するため、`xxx.xxx.xxx.xxx` のような無効なIPのままnginxがクラッシュループする事故は起きない。内容は [scripts/deploy/render-nginx-conf.sh](../../../scripts/deploy/render-nginx-conf.sh) を参照。

### 11-2. 環境変数ファイルの配置

**作業場所：ローカル**

```bash
# リポジトリの example ファイルを EC2 に転送（Step 11-0 と合わせて実施）
# scp は 11-0 で実施済み
```

**作業場所：EC2（SSH接続）**

```bash
# 値を実際の環境に合わせて編集
vi /app/.env

chmod 600 /app/.env
```

設定が必要な項目：

| 変数 | 設定値 |
|------|-------|
| `DATABASE_URL` | `postgresql://postgres:（パスワード）@（RDSエンドポイント）:5432/app_db`。パスワードに `@` `:` `/` `#` `?` が含まれる場合はURLエンコードする（例：`@` → `%40`） |
| `JWT_SECRET` / `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | 本番は Gatekeeper に認証を委譲するため未使用（→ [env.md](../env.md#3-2-jwt設定)） |
| `GATEKEEPER_BASE_URL` | Gatekeeper の公開URL（例：`https://gatekeeper.example.com`）。**本番の認証に必須** |
| `GATEKEEPER_CLIENT_APP_ID` | Gatekeeper に登録したこのアプリの `app_id`（UUID v4）。**本番の認証に必須** |
| `APP_URL` / `SES_*` / `S3_*` | メール送信・画像アップロードは未実装のため設定不要（→ [env.md](../env.md#3-5-aws設定sess3)） |

変数の詳細は [env.md](../env.md) を参照。

### 11-3. docker-compose.ymlの転送確認

**作業場所：EC2（SSH接続）**

`docker-compose.yml`（リポジトリルート）は11-0で転送済みです。内容を確認します。

```bash
cat /app/docker-compose.yml
# → nginx・app サービスが定義されていること
```

### 11-4. コンテナの起動

**作業場所：ローカル**

```bash
./scripts/deploy/remote-deploy.sh
```

EC2上でECRにログイン（IAMロール経由。アクセスキーの発行・設定は不要）し、`docker-compose pull` → `docker-compose up -d --force-recreate app` を実行する。nginxコンテナは Step 11-1 で起動済み。内容は [scripts/deploy/remote-deploy.sh](../../../scripts/deploy/remote-deploy.sh) を参照。

### 11-5. DBマイグレーション実行

**作業場所：EC2（SSH接続）**（`source scripts/deploy/deploy.env && ssh -i "$SSH_KEY_PATH" "$EC2_USER@$ELASTIC_IP"` でSSH接続）

> **`docker-compose` を手動で実行する場合は、先に以下を実行する。** `docker-compose.yml` が `APP_NAME`・`AWS_REGION`・`AWS_ACCOUNT_ID`・`ECR_REPO_NAME` を参照するため、未設定だと変数未展開の警告が出る（`ps`・`exec`・`logs` は動作する）。スクリプト経由（`scripts/deploy/*.sh`）なら `lib.sh` の `ssh_ec2()` が自動で設定する。
>
> ```bash
> export APP_NAME=… AWS_REGION=… AWS_ACCOUNT_ID=… ECR_REPO_NAME=…
> ```

```bash
cd /app

# appコンテナが起動していることを確認してからマイグレーションを実行
docker-compose ps

# tsx は本番イメージに含まれないため node で直接実行する
docker-compose exec app node backend/dist/backend/src/db/migrate.js
# → "Migration completed" と表示されること
```

### 11-6. 初期データ投入

**作業場所：EC2（SSH接続）**（`docker-compose` を手動実行する際の環境変数は [11-5 の注記](#11-5-dbマイグレーション実行)を参照）

```bash
docker-compose exec app node backend/dist/backend/src/db/seed.js
# → "シード完了: マスタデータは Enum で管理されています" と表示されること
```

> 現状のテンプレートでは**シードは何も投入しない**（マスタデータは PostgreSQL Enum で管理し、ユーザーは本番では Gatekeeper 側で管理するため。`docs/db/_user.md` 参照）。アプリ固有の初期データが必要になった場合は `backend/src/db/seed.ts` に追加する。

---

## Step 12: 動作確認

**作業場所：ローカル + ブラウザ**

```bash
./scripts/deploy/health-check.sh
```

コンテナの状態・アプリの内部疎通（`docker-compose exec app wget`。イメージが node:22-alpine ベースで curl が無いため wget を使う）・HTTPS疎通・HTTPリダイレクト・SSL証明書の有効期限をまとめて確認する。内容は [scripts/deploy/health-check.sh](../../../scripts/deploy/health-check.sh) を参照。

**✅ 最終チェックリスト**

- [ ] `docker-compose ps` で全コンテナがUp
- [ ] `https://<DOMAIN>` にブラウザでアクセスできる
- [ ] HTTP → HTTPSに自動リダイレクトされる
- [ ] ホワイトリスト外のIPからアクセスすると `403` になる
- [ ] 保護ルートへアクセスすると Gatekeeper のサインイン画面へリダイレクトされ、認証後に戻ってこられる
- [ ] EC2再起動後にコンテナが自動起動する（`restart: unless-stopped`）

> **注意**: 本アプリの `verifyViaGatekeeper()`（`backend/src/middleware/auth.ts`）は Introspection レスポンスの `roleType` を必須とする。Gatekeeper 側が `roleType` を返すよう対応するまでは本番の認証済みリクエストが 500 になり、上記の認証に関する項目は達成できない（`docs/overview.md` の「既知のブロッカー」を参照）。

---

← [AWSリソース作成（Step 1〜8）](./initial-deploy-aws.md) | [通常デプロイ・ロールバック・トラブルシューティング](./operations.md) →
