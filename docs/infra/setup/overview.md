# デプロイ手順書

## 目次

1. [概要](#1-概要)
2. [前提条件](#2-前提条件)
3. [管理範囲（アプリごと / AWSアカウント共通）](#3-管理範囲アプリごと--awsアカウント共通)
4. 初回デプロイ手順
   - [Step 1〜8: AWSリソース作成](./initial-deploy-aws.md)
   - [Step 9〜12: EC2内環境構築・起動・確認](./initial-deploy-ec2.md)
5. [通常デプロイ・ロールバック・トラブルシューティング](./operations.md)

---

## 1. 概要

| 項目 | 内容 |
|------|------|
| 対象環境 | 本番（Production） |
| 作業場所 | ローカル中心（`scripts/deploy/*.sh` が内部でSSHする）。一部の作業はEC2に直接SSH接続 |
| 所要時間 | 初回：約2〜3時間 / 通常更新：約10分 |

### 作業順序

```
IAM → ECR → CloudWatch Logs → SES → EC2+SG → RDS → Elastic IP → Route 53
  → EC2内構築 → Certbot → アプリ起動 → DBマイグレーション → シード実行 → 動作確認
```

> Route 53はElastic IP確定後、CertbotはDNS伝播後でないと失敗するため順序厳守。

---

## 2. 前提条件

### ローカル環境（AWSアカウント共通・初回のみ）

- [ ] AWS CLIインストール済み（`aws --version`）
- [ ] AWS CLIに管理者権限のプロファイル設定済み（`aws configure`済み）
- [ ] Dockerインストール済み（`docker --version`）
- [ ] 自分のグローバルIPを把握済み（`curl ifconfig.me`）

### AWSアカウント（AWSアカウント共通・初回のみ）

- [ ] AWSアカウント作成済み
- [ ] ルートアカウントにMFA設定済み
- [ ] 作業用IAMユーザー作成済み（AdministratorAccess）

### その他（アプリごとに確認）

- [ ] 使用するドメイン名（またはサブドメイン）が決まっている
- [ ] Route 53にホストゾーンが作成済み（既存ドメインのホストゾーンを使う場合は作成済みであることの確認のみでよい）
- [ ] `scripts/deploy/deploy.env` を作成済み（`cp scripts/deploy/deploy.env.example scripts/deploy/deploy.env` して値を設定。デプロイ手順内のコマンドはこのファイルを読み込むスクリプト経由で実行する）
- [ ] Gatekeeper 側にこのアプリを登録済み（`PUT /api/v1/apps`）で `app_id` を控えてある。対象ユーザーへのロール割り当ても実施済み（未割り当てのユーザーは本番で 403 になる）。手順は `docs/overview.md` の「事前登録が必要な設定」を参照

---

## 3. 管理範囲（アプリごと / AWSアカウント共通）

個人プロジェクトのため、同一AWSアカウント上で複数のアプリ（プロジェクト）を今後デプロイする可能性がある。その際に何を使い回せて、何を新規に作る必要があるかを明確にする。

### 3-1. AWSアカウント共通（一度作れば全アプリで使い回すもの）

| 項目 | 内容 |
|------|------|
| AWSアカウント本体 | 新規アプリのたびに作成しない |
| ルートアカウントのMFA設定 | アカウントに1つ |
| 作業用IAMユーザー（AdministratorAccess）とAWS CLIプロファイル | 全アプリの作業に共通で使う |
| ローカル環境のDocker・AWS CLIインストール | マシンに1つ |
| デフォルトVPC | リージョンごとにAWSが自動作成済み。アプリごとに作り直さない |
| Route 53 ホストゾーン | ベースドメイン（例：`example.com`）を既に持っている場合、そのホストゾーンは共通。アプリはサブドメインのレコードを追加するだけでよい |

### 3-2. アプリごとに新規作成するもの（本プロジェクトでは `<APP_NAME>-*`〔`deploy.env` の `APP_NAME`。例：`gatekeeper-*`〕の名前で統一）

| 項目 | 本プロジェクトでの名前 | 参照 |
|------|----------------------|------|
| IAMロール（EC2用）とインラインポリシー | `<APP_NAME>-ec2-role` / `ses-policy` / `cloudwatch-logs-policy` / `certbot-dns-route53-policy` | [Step 1](./initial-deploy-aws.md#step-1-iam設定) |
| ECRリポジトリ | `<ECR_REPO_NAME>` | [Step 2](./initial-deploy-aws.md#step-2-ecrセットアップ) |
| CloudWatch Logsロググループ | `/<APP_NAME>/app` / `/<APP_NAME>/nginx` | [Step 3](./initial-deploy-aws.md#step-3-cloudwatch-logsセットアップ) |
| SESの送信ドメイン認証 | `<DOMAIN>`（例：`gatekeeper.example.com`） | [Step 4](./initial-deploy-aws.md#step-4-sesセットアップ) |
| EC2セキュリティグループ・インスタンス・キーペア | `<APP_NAME>-sg` / `<APP_NAME>` / `<APP_NAME>-key` | [Step 5](./initial-deploy-aws.md#step-5-ec2セットアップ) |
| RDSセキュリティグループ・インスタンス | `<APP_NAME>-rds-sg` / `<APP_NAME>-db` | [Step 6](./initial-deploy-aws.md#step-6-rdsセットアップ) |
| Elastic IP | （アプリごとに1つ割り当て） | [Step 7](./initial-deploy-aws.md#step-7-elastic-ip割り当て) |
| Route 53 Aレコード | `<DOMAIN>` / `www.<DOMAIN>` | [Step 8](./initial-deploy-aws.md#step-8-route-53設定) |
| `.env`（`DATABASE_URL` / `GATEKEEPER_*` 等） | アプリごとに個別の値 | [env.md](../env.md) |
| デプロイスクリプト変数（`scripts/deploy/deploy.env`） | AWSアカウントID・Elastic IP・ドメイン・SSH鍵パス等 | [scripts/deploy/deploy.env.example](../../../scripts/deploy/deploy.env.example) |

> 新しいアプリを追加する場合は、3-2の項目をアプリ名（例：`newapp-*`）で作り直し、3-1の項目はそのまま使い回す。
