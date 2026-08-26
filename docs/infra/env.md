# 環境変数定義書

## 目次

1. [概要](#1-概要)
2. [管理方針](#2-管理方針)
3. [環境変数一覧](#3-環境変数一覧)
   - [アプリケーション基本設定](#3-1-アプリケーション基本設定)
   - [JWT設定](#3-2-jwt設定)
   - [Gatekeeper連携設定](#3-3-gatekeeper連携設定)
   - [データベース設定](#3-4-データベース設定)
   - [AWS設定（SES・S3）](#3-5-aws設定sess3)
4. [デプロイスクリプト変数（scripts/deploy/deploy.env）](#4-デプロイスクリプト変数scriptsdeploydeployenv)
   - [AWS・ECR設定](#4-1-awsecr設定)
   - [EC2接続設定](#4-2-ec2接続設定)
   - [ドメイン設定](#4-3-ドメイン設定)
   - [Certbot設定](#4-4-certbot設定)
   - [Nginx設定](#4-5-nginx設定)
   - [Route 53・セキュリティグループ設定](#4-6-route-53セキュリティグループ設定)

---

## 1. 概要

| 項目 | 内容 |
|------|------|
| 対象アプリ | このテンプレートを元に構築したアプリ（`docs/overview.md` 参照） |
| 管理方式 | `.env` ファイル（EC2上に直接配置） |
| 機密情報の扱い | Gitには絶対にコミットしない（`.gitignore`に追加済み） |

> このファイルはアプリケーション（frontend・backend）が読み込む `.env` を対象とする。デプロイスクリプト（`scripts/deploy/*.sh`）専用の変数は性質が異なる別ファイル `scripts/deploy/deploy.env` で管理する。詳細は [4. デプロイスクリプト変数](#4-デプロイスクリプト変数scriptsdeploydeployenv) を参照。

---

## 2. 管理方針

### 機密レベル定義

| レベル | 説明 | 例 |
|--------|------|-----|
| 🔴 **SECRET** | 漏洩すると直接被害が出る情報 | DBパスワード、JWT秘密鍵、外部サービスのAPIキー |
| 🟡 **PRIVATE** | 外部に公開すべきでない情報 | ドメイン名、送信元メールアドレス |
| 🟢 **PUBLIC** | 公開されても問題ない情報 | リージョン名、環境名 |

### ルール

- 🔴 SECRET の変数は `.env` ファイルで管理し、EC2上に直接配置する
- `.env` ファイルは `.gitignore` に必ず追加する
- AWSへの認証はEC2にアタッチしたIAMロールで行い、アクセスキーは発行・設定しない
- ローカル開発用・本番用それぞれ example ファイルを用意し、`cp <example> .env` でコピーして使う
- `.env` は全パッケージ（frontend・backend）で共有される1ファイル
- 変数の追加・変更は必ずこの定義書を更新する

---

## 3. 環境変数一覧

### 3-1. アプリケーション基本設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `NODE_ENV` | ✅ | 🟢 PUBLIC | 実行環境。`production` 以外ではSwagger UIが有効になり、サインアップ・パスワードリセットのトークンをメール送信せずAPIレスポンスで直接返す | `production` / `development` |
| `PORT` | ✅ | 🟢 PUBLIC | backend の待受ポート | `3000` |
| `APP_URL` | —（未実装） | 🟡 PRIVATE | frontend の公開URL。メール本文のリンク生成に使う想定だが、メール送信が未実装のため現状コードからは参照していない（→ [3-5](#3-5-aws設定sess3)） | `https://<DOMAIN>` |
| `ANTHROPIC_API_KEY` | ✅（ローカル） | 🔴 SECRET | `npm run claude`（Claude Code CLI）用APIキー。backend ランタイムでは未使用 | `sk-ant-...` |

### 3-2. JWT設定

本番環境の認証は Gatekeeper に委譲するため、以下の3変数は `production` 以外でのみ使用する（`backend/src/middleware/auth.ts` の `requireAuth()` が `NODE_ENV` で分岐し、`/api/v1/auth/*` も本番では登録されない）。

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `JWT_SECRET` | ✅（ローカル） | 🔴 SECRET | JWT署名用の秘密鍵。本番は Gatekeeper に認証を委譲するため未使用 | ランダム32文字以上 |
| `JWT_ACCESS_EXPIRES_IN` | ✅（ローカル） | 🟢 PUBLIC | アクセストークン有効期限（秒）。未設定時は `2400` | `2400` |
| `JWT_REFRESH_EXPIRES_IN` | ✅（ローカル） | 🟢 PUBLIC | リフレッシュトークン有効期限（秒）。未設定時は `86400` | `86400` |

### 3-3. Gatekeeper連携設定

本番環境の認証は Gatekeeper（ユーザー・権限を一元管理する別アプリ）に委譲する（`docs/api/_auth.md`・`docs/overview.md` 参照）。以下の2変数は `backend/src/middleware/auth.ts` が読み込む。

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `GATEKEEPER_BASE_URL` | ✅（本番） | 🟡 PRIVATE | Gatekeeper の Introspection API・サインイン画面の接続先。未設定時は 500 `Gatekeeper connection is not configured` を返す | `https://gatekeeper.example.com` |
| `GATEKEEPER_CLIENT_APP_ID` | ✅（本番） | 🟡 PRIVATE | Gatekeeper に登録したこのアプリの `app_id`。Introspection のレスポンスから自アプリ向けロールを抽出する際に使う | UUID v4 |

### 3-4. データベース設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `DATABASE_URL` | ✅ | 🔴 SECRET | DB接続URL（全情報を含む） | `postgresql://user:pass@host:5432/app_db` |

### 3-5. AWS設定（SES・S3）

> **メール送信（SES）・画像アップロード（S3）は未実装。** `@aws-sdk/client-ses` / `@aws-sdk/client-s3` を `backend/package.json` の依存に入れてあるのみで、コードからは参照していない。実装時にこの表の「必須」列を更新する。

> 本構成ではEC2にIAMロール（`<APP_NAME>-ec2-role`）をアタッチし、AWS SDK の認証をロールに委ねる。
> そのため `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` は**使用しない**。

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `AWS_REGION` | —（未実装） | 🟢 PUBLIC | AWS SDK の既定リージョン | `ap-northeast-1` |
| `SES_REGION` | —（未実装） | 🟢 PUBLIC | SESのリージョン | `ap-northeast-1` |
| `SES_FROM_ADDRESS` | —（未実装） | 🟡 PRIVATE | 送信元メールアドレス（SESで検証済みである必要がある） | `noreply@<DOMAIN>` |
| `SES_FROM_NAME` | —（未実装） | 🟡 PRIVATE | 送信者の表示名 | `<APP_NAME>` |
| `S3_BUCKET_NAME` | —（未実装） | 🟡 PRIVATE | 画像アップロード先のS3バケット名 | `<APP_NAME>-images` |
| `S3_REGION` | —（未実装） | 🟢 PUBLIC | S3のリージョン | `ap-northeast-1` |

---

## 4. デプロイスクリプト変数（scripts/deploy/deploy.env）

| 項目 | 内容 |
|------|------|
| 用途 | `scripts/deploy/*.sh`（ビルド・push・EC2への転送・証明書取得・ロールバック等）が読み込む、デプロイ作業専用の変数 |
| 対象 | ローカル開発マシンのみ。EC2上にファイルとして配置しない（app コンテナからも参照されない）。ただし EC2 上の `docker-compose.yml` が `APP_NAME`・`AWS_REGION`・`AWS_ACCOUNT_ID`・`ECR_REPO_NAME` を参照するため、`scripts/deploy/lib.sh` の `ssh_ec2()` が実行のたびにリモートシェルへ export する |
| 管理方式 | `scripts/deploy/deploy.env` ファイル |
| 機密情報の扱い | Gitには絶対にコミットしない（`.gitignore`に追加済み） |
| サンプル | `scripts/deploy/deploy.env.example`（`cp scripts/deploy/deploy.env.example scripts/deploy/deploy.env` して値を埋める） |

各スクリプトは自分が使う変数だけを検証する（共通は `APP_NAME`・`AWS_REGION`・`AWS_PROFILE`・`AWS_ACCOUNT_ID`・`ECR_REPO_NAME`、EC2へSSHするスクリプトは追加で `ELASTIC_IP`・`SSH_KEY_PATH`・`EC2_USER`）。そのため初回デプロイの早い段階（Step 2 のイメージpush時など）では、まだ確定していない変数を空のままにしてよい。

上記の1〜3章で定義しているアプリケーション用 `.env`（EC2上の `/app/.env`）とは別物であり、変数名も重複しない。`docs/infra/setup/` 配下のデプロイ手順書（overview.md / initial-deploy-aws.md / initial-deploy-ec2.md / operations.md）のコマンドは、いずれもこのファイルを `source` するスクリプト経由で実行する。

### 4-1. AWS・ECR設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `APP_NAME` | ✅ | 🟢 PUBLIC | AWSリソース名の共通プレフィックス（本書内で `<APP_NAME>-sg` 等として参照される） | `gatekeeper` |
| `AWS_REGION` | ✅ | 🟢 PUBLIC | AWSリージョン | `ap-northeast-1` |
| `AWS_PROFILE` | ✅ | 🟢 PUBLIC | ローカルの `aws configure` プロファイル名 | `gatekeeper` |
| `AWS_ACCOUNT_ID` | ✅ | 🟡 PRIVATE | AWSアカウントID（ECRのレジストリURI組み立てに使用） | `123456789012` |
| `ECR_REPO_NAME` | ✅ | 🟢 PUBLIC | ECRリポジトリ名 | `gatekeeper` |

### 4-2. EC2接続設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `ELASTIC_IP` | ✅ | 🟢 PUBLIC | EC2のElastic IP（SSH/SCP接続先） | `203.0.113.10` |
| `SSH_KEY_PATH` | ✅ | 🟢 PUBLIC | SSH秘密鍵ファイルのパス（鍵本体は別途 `chmod 400` で保護。Gitには含めない） | `~/.ssh/gatekeeper-key.pem` |
| `EC2_USER` | ✅ | 🟢 PUBLIC | EC2のSSHログインユーザー | `ubuntu` |

### 4-3. ドメイン設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `DOMAIN` | ✅ | 🟢 PUBLIC | アプリの本番ドメイン | `gatekeeper.example.com` |
| `WWW_DOMAIN` | ✅ | 🟢 PUBLIC | `www` サブドメイン | `www.gatekeeper.example.com` |

### 4-4. Certbot設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `CERTBOT_EMAIL` | ✅（`issue-cert.sh`実行前） | 🟡 PRIVATE | Let's Encrypt証明書の更新通知先メールアドレス | 個人のメールアドレス |

### 4-5. Nginx設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `ALLOWED_IPS` | ✅（`render-nginx-conf.sh`実行前） | 🟡 PRIVATE | nginxのIPホワイトリスト（スペース区切りで複数可） | `1.2.3.4 5.6.7.8` |

### 4-6. Route 53・セキュリティグループ設定

| 変数名 | 必須 | レベル | 説明 | 設定例 |
|--------|------|--------|------|--------|
| `HOSTED_ZONE_ID` | —（スクリプト未使用） | 🟢 PUBLIC | Route 53ホストゾーンID（Step 1-3のIAMポリシー作成時に参照。スクリプトからは未使用） | `Z0123456789ABCDEFGHIJ` |
| `SECURITY_GROUP_ID` | ✅（`update-ip-whitelist.sh`実行前） | 🟢 PUBLIC | `<APP_NAME>-sg` のセキュリティグループID | `sg-0123456789abcdef0` |
