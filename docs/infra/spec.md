# インフラ仕様書

## 目次

1. [概要](#1-概要)
2. [構成図](#2-構成図)
3. [サービス一覧](#3-サービス一覧)
4. [ネットワーク設計](#4-ネットワーク設計)
5. [セキュリティ設計](#5-セキュリティ設計)
6. [各サービス詳細設定](#6-各サービス詳細設定)
7. [デプロイフロー](#7-デプロイフロー)
8. [運用手順](#8-運用手順)
9. [費用見積もり](#9-費用見積もり)
10. [TODO / 今後の拡張](#10-todo--今後の拡張)

---

## 1. 概要

| 項目 | 内容 |
|------|------|
| プロジェクト名 | `<APP_NAME>`（`deploy.env` の `APP_NAME`。このテンプレートを元に構築したアプリ） |
| 環境 | 本番（Production） |
| リージョン | ap-northeast-1（東京） |
| ドメイン | `<DOMAIN>`（例：`gatekeeper.example.com`） |

### 設計方針

- 個人プロジェクトのため、コストを最低限に抑える
- ALBを使用せず、Nginx + Certbotでシンプルに構成
- セキュリティグループのIPホワイトリストでアクセスを制限
- AWSマネージドサービス（RDS・ECR・CloudWatch Logs）を活用し、インフラ管理コストを削減

---

## 2. 構成図

```mermaid
graph TD
    Internet(["🌐 Internet"])

    subgraph AWS["AWS"]
        subgraph Route53["Route 53"]
            DNS["DNS管理\n&lt;DOMAIN&gt; → Elastic IP"]
        end

        subgraph VPC["VPC"]
            SG["🔒 Security Group\nIPホワイトリスト\nport: 443, 80, 22"]

            subgraph EC2["EC2 (Ubuntu Server 26.04 LTS)"]
                Certbot["📜 Certbot\nSSL証明書管理\n(Let's Encrypt)"]
                Nginx["⚙️ Nginx\nSSL終端\nリバースプロキシ\n:443 → :3000"]
                App["🐳 Docker App\nlocalhost:3000"]
            end

            RDS["🗄️ RDS\nPostgreSQL 16\n(外部非公開)"]

            Certbot -- "証明書を提供" --> Nginx
            Nginx -- "proxy_pass" --> App
            App -- "TCP:5432" --> RDS
        end

        ECR["📦 ECR\nDockerイメージ管理"]
        SES["✉️ SES\nメール送信（未実装）"]
        CloudWatch["📊 CloudWatch Logs\nログ保存・監視"]
    end

    Internet -- "HTTPS" --> DNS
    DNS -- "Elastic IP" --> SG
    SG -- "許可IPのみ通過" --> Nginx
    EC2 -- "docker pull" --> ECR
    App -. "AWS SDK（未実装）" .-> SES
    App -- "awslogs" --> CloudWatch
    Nginx -- "awslogs" --> CloudWatch
```

---

## 3. サービス一覧

| サービス | 用途 | 備考 |
|---------|------|------|
| EC2 | アプリケーションサーバー | Docker・Nginx・Certbotを実行 |
| RDS | データベース（PostgreSQL 16） | EC2からのみアクセス可、外部非公開 |
| ECR | Dockerイメージリポジトリ | プッシュはローカルのCI/CDから実施 |
| SES | トランザクションメール送信（サインアップ・パスワードリセット） | **未実装**（`@aws-sdk/client-ses` を依存に追加済みだがコードから未参照。→ [env.md](./env.md#3-5-aws設定sess3)） |
| CloudWatch Logs | アプリ・Nginxログの収集・保存・監視 | Dockerのawslogsドライバーで転送 |
| Route 53 | DNSレコード管理 | Aレコードで Elastic IP に紐付け |
| Elastic IP | EC2の固定IPアドレス | 再起動後もIPを固定 |
| Certbot | SSL/TLS証明書の取得・更新 | Let's Encrypt を使用（無料） |
| Nginx | SSL終端 / リバースプロキシ | Dockerコンテナとして稼働 |

---

## 4. ネットワーク設計

### 4-1. Elastic IP

| 項目 | 値 |
|------|-----|
| 割り当て対象 | EC2インスタンス |
| IPアドレス | `<ELASTIC_IP>`（`deploy.env` の `ELASTIC_IP`。→ [env.md](./env.md#4-2-ec2接続設定)） |

### 4-2. Route 53 DNSレコード

| レコード種別 | 名前 | 値 | TTL |
|------------|------|-----|-----|
| A | `<DOMAIN>`（例：`gatekeeper.example.com`） | Elastic IP | 300 |
| A | `www.<DOMAIN>` | Elastic IP | 300 |

### 4-3. ポート設計（EC2内部）

| ポート | プロセス | 説明 |
|--------|---------|------|
| 443 | Nginx | HTTPS受信（外部公開） |
| 80 | Nginx | HTTP受信 → 443へリダイレクト |
| 3000 | Docker App | Nginxからのみ受信（外部非公開） |
| 22 | SSH | 管理用（ホワイトリストIPのみ） |

### 4-4. RDS接続情報

| 項目 | 値 |
|------|-----|
| エンドポイント | `<APP_NAME>-db`.xxxxxxxxx.ap-northeast-1.rds.amazonaws.com の形式（例：`gatekeeper-db.xxxxxxxxx.ap-northeast-1.rds.amazonaws.com`）。値はEC2上の `.env` の `DATABASE_URL` に設定する → [env.md](./env.md#3-4-データベース設定) |
| ポート | 5432 |
| データベース名 | app_db |
| 接続元 | EC2（appコンテナ）のみ。外部からの直接接続は不可 |

---

## 5. セキュリティ設計

### 5-1. セキュリティグループ — EC2（`<APP_NAME>-sg`、例：`gatekeeper-sg`）

| ポート | プロトコル | 許可ソース | 用途 |
|--------|-----------|-----------|------|
| 443 | TCP | ホワイトリストIP（/32） | HTTPS |
| 80 | TCP | ホワイトリストIP（/32） | HTTP（443へリダイレクト） |
| 22 | TCP | 管理者IP（/32） | SSH |

> **アウトバウンド**：すべて許可（0.0.0.0/0）

### 5-2. セキュリティグループ — RDS（`<APP_NAME>-rds-sg`）

| ポート | プロトコル | 許可ソース | 用途 |
|--------|-----------|-----------|------|
| 5432 | TCP | EC2セキュリティグループ（`<APP_NAME>-sg`）のみ | PostgreSQL接続 |

> インターネットからの直接接続は不可。`--no-publicly-accessible` で作成する。

### 5-3. IPホワイトリスト管理

ホワイトリストは**セキュリティグループ（AWS側）とnginx（コンテナ側）の2層**で構成し、いずれも `scripts/deploy/deploy.env` を唯一の source とする。

| 層 | 設定元 | 反映コマンド |
|----|--------|------------|
| セキュリティグループ（`<APP_NAME>-sg` のポート443・80・22） | `deploy.env` の `SECURITY_GROUP_ID` | `scripts/deploy/update-ip-whitelist.sh 旧IP 新IP` |
| nginx（`allow` ディレクティブ） | `deploy.env` の `ALLOWED_IPS`（スペース区切りで複数可） | `scripts/deploy/render-nginx-conf.sh` |

> IPが変わった場合は `deploy.env` を更新した上で、上記2つのコマンドを実行して両層に反映する（→ [8-1](#8-1-ipホワイトリスト更新)）。

### 5-4. IAMロール（EC2にアタッチ）

ロール名：`<APP_NAME>-ec2-role`（例：`gatekeeper-ec2-role`）

| ポリシー | 用途 |
|---------|------|
| `AmazonEC2ContainerRegistryReadOnly` | ECRからのイメージpull |
| `ses-policy`（カスタムインラインポリシー） | メール送信（`<DOMAIN>` のみ） |
| `cloudwatch-logs-policy`（カスタムインラインポリシー） | ログ送信（`/<APP_NAME>/*` のみ） |
| `certbot-dns-route53-policy`（カスタムインラインポリシー） | 証明書のDNS-01検証（Route 53のTXTレコード書き込み。→ [5-5](#5-5-ssltls)） |

### 5-5. SSL/TLS

| 項目 | 内容 |
|------|------|
| 証明書発行元 | Let's Encrypt（Certbot） |
| 証明書の有効期限 | 90日 |
| 自動更新 | cronで毎日チェック（実際の更新は期限30日前以降） |
| 対応プロトコル | TLS 1.2 / 1.3 |
| 検証方式 | DNS-01（`certbot --dns-route53`）。IPホワイトリスト運用のため、ポート80を開放するHTTP-01は使わない（→ [5-3](#5-3-ipホワイトリスト管理)） |
| 必要なプラグイン | `python3-certbot-dns-route53`（EC2にインストール）。IAMは `certbot-dns-route53-policy`（→ [5-4](#5-4-iamロールec2にアタッチ)） |

---

## 6. 各サービス詳細設定

### 6-1. EC2

| 項目 | 値 |
|------|-----|
| インスタンスタイプ | t4g.micro |
| AMI | Ubuntu Server 26.04 LTS |
| ストレージ | gp3 / 20GB |
| キーペア | `<APP_NAME>-key`（例：`gatekeeper-key`） |
| IAMロール | `<APP_NAME>-ec2-role` |

**インストールソフトウェア：**

| ソフトウェア | バージョン | 用途 |
|------------|-----------|------|
| Docker | 最新安定版 | コンテナ実行 |
| Docker Compose | 最新安定版 | 複数コンテナ管理 |
| Certbot | 最新安定版 | SSL証明書管理 |
| AWS CLI | v2 | AWSリソース操作 |

### 6-2. RDS

| 項目 | 値 |
|------|-----|
| インスタンス識別子 | `<APP_NAME>-db` |
| インスタンスクラス | db.t4g.micro |
| エンジン | PostgreSQL 16 |
| ストレージ | gp3 / 20GB |
| データベース名 | app_db |
| マスターユーザー | postgres |
| マルチAZ | 無効（コスト削減のため） |
| パブリックアクセス | 無効（`--no-publicly-accessible`） |
| バックアップ保持期間 | 7日間 |
| セキュリティグループ | `<APP_NAME>-rds-sg`（EC2からのみ5432を許可） |

### 6-3. ECR

| 項目 | 値 |
|------|-----|
| リポジトリ名 | `<ECR_REPO_NAME>`（例：`gatekeeper`） |
| URI | 123456789012.dkr.ecr.ap-northeast-1.amazonaws.com/`<ECR_REPO_NAME>` |
| イメージタグ | latest / バージョン番号（例：v1.0.0） |
| イメージタグのミュータビリティ | ミュータブル（`latest` タグを都度上書きプッシュするため） |
| イメージスキャン | プッシュ時にスキャンを有効化 |
| 暗号化設定 | AES-256（デフォルト。KMSは未使用） |

### 6-4. SES

> **メール送信は未実装。** 以下は実装に備えた事前準備（ドメイン認証・IAMポリシー）の設定値。→ [env.md](./env.md#3-5-aws設定sess3)

| 項目 | 値 |
|------|-----|
| 送信元ドメイン | `<DOMAIN>`（例：`gatekeeper.example.com`） |
| 送信元メールアドレス | `noreply@<DOMAIN>` |
| 認証方式 | ドメイン認証（DKIM設定） |
| 送信制限 | サンドボックス解除申請が必要（本番利用時） |
| リージョン | ap-northeast-1 |
| 用途 | サインアップトークン・パスワードリセットトークンの送信（実装時）。**現状は全環境でAPIレスポンスに直接返している**（`API-AUTH-01` / `API-AUTH-06`） |

### 6-5. CloudWatch Logs

| 項目 | 値 |
|------|-----|
| ロググループ（アプリ） | `/<APP_NAME>/app`（例：`/gatekeeper/app`） |
| ロググループ（Nginx） | `/<APP_NAME>/nginx` |
| 保持期間 | 30日 |
| 転送方式 | Docker `awslogs` ログドライバー |
| リージョン | ap-northeast-1 |

**docker-compose.yml のログ設定例：**

```yaml
services:
  app:
    logging:
      driver: awslogs
      options:
        awslogs-region: ${AWS_REGION}
        awslogs-group: /${APP_NAME}/app
        awslogs-create-group: "true"
  nginx:
    logging:
      driver: awslogs
      options:
        awslogs-region: ${AWS_REGION}
        awslogs-group: /${APP_NAME}/nginx
        awslogs-create-group: "true"
```

> `docker-compose.yml` は `${AWS_REGION}` / `${APP_NAME}` を実行時に解決するため、EC2上で `docker-compose` を手動実行する場合は事前の `export` が必要（→ [11-5](./setup/initial-deploy-ec2.md#11-5-dbマイグレーション実行)）。

> EC2にアタッチした `<APP_NAME>-ec2-role` に `cloudwatch-logs-policy`（カスタムインラインポリシー、`/<APP_NAME>/*` へのログ送信を許可）が必要。

---

### 6-6. Nginx設定概要

```nginx
server {
    listen 80;
    server_name <DOMAIN> www.<DOMAIN>;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name <DOMAIN> www.<DOMAIN>;

    ssl_certificate     /etc/letsencrypt/live/<DOMAIN>/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/<DOMAIN>/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # IPホワイトリスト
    allow xxx.xxx.xxx.xxx;
    deny  all;

    # API・ヘルスチェック → バックエンド
    location /api/ {
        proxy_pass         http://app:3000;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }

    location /health {
        proxy_pass         http://app:3000;
        proxy_set_header   Host $host;
    }

    # フロントエンド（React SPA）
    location / {
        root  /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 7. デプロイフロー

初回セットアップ・通常デプロイとも、実行コマンドは環境固有の値（AWSアカウントID・Elastic IP・ドメイン等）を集約した `scripts/deploy/deploy.env` を読み込む `scripts/deploy/*.sh` 経由で実行する。詳細は各手順書を参照（[overview.md](./setup/overview.md) → [initial-deploy-aws.md](./setup/initial-deploy-aws.md) / [initial-deploy-ec2.md](./setup/initial-deploy-ec2.md) / [operations.md](./setup/operations.md)）。

### 7-1. 初回セットアップ

```
1.  IAMロール作成（<APP_NAME>-ec2-role / <APP_NAME>-ec2-profile）
    └─ ses-policy / cloudwatch-logs-policy / certbot-dns-route53-policy（カスタムインラインポリシー）をアタッチ
2.  ECRリポジトリ作成 → Dockerイメージビルド・プッシュ（scripts/deploy/build-and-push.sh）
3.  CloudWatch Logsロググループ作成（/<APP_NAME>/app, /<APP_NAME>/nginx）
4.  SESドメイン認証（メール送信は未実装。実装に備えた事前準備）
5.  EC2起動（IAMロールアタッチ） → セキュリティグループ作成
6.  RDS作成（EC2 SGからのTCP:5432を許可） → エンドポイント取得
7.  Elastic IP割り当て
8.  Route 53 Aレコード設定（DNS伝播待ち）
9.  EC2にDocker・Docker Compose・AWS CLI・Certbotインストール
10. Certbotで証明書取得（scripts/deploy/issue-cert.sh）
11. ファイル転送（scripts/deploy/sync-app-files.sh）→ Nginx設定生成（scripts/deploy/render-nginx-conf.sh）
    → コンテナ起動（scripts/deploy/remote-deploy.sh。awslogsドライバー設定済み）
12. DBマイグレーション実行（docker-compose exec app node backend/dist/backend/src/db/migrate.js）
13. 初期データ投入（docker-compose exec app node backend/dist/backend/src/db/seed.js）
```

### 7-2. 通常デプロイ（更新時）

```
1. ローカルでコード修正
2. ./scripts/deploy/build-and-push.sh    # Dockerイメージをビルド・ECRへプッシュ
3. ./scripts/deploy/sync-app-files.sh    # フロントエンド・docker-compose.ymlをEC2に転送
4. ./scripts/deploy/remote-deploy.sh     # EC2上でpull・docker-compose up -d --force-recreate
```

---

## 8. 運用手順

### 8-1. IPホワイトリスト更新

IPアドレスが変わった場合：

```bash
./scripts/deploy/update-ip-whitelist.sh 旧IP 新IP
```

`<APP_NAME>-sg` のポート443・80・22のインバウンドルールを旧IPから新IPへ差し替える（`deploy.env` の `SECURITY_GROUP_ID` を使用）。nginx側の `ALLOWED_IPS`（[5-3](#5-3-ipホワイトリスト管理)）も変わる場合は `deploy.env` を更新した上で `scripts/deploy/render-nginx-conf.sh` も再実行する。

### 8-2. SSL証明書の確認

```bash
# 証明書の有効期限確認
sudo certbot certificates

# 手動更新（通常はcronで自動更新）
sudo certbot renew
```

### 8-3. ログ確認

**CloudWatch Logs（推奨）：**

```bash
# アプリログの直近50件を取得
aws logs get-log-events \
  --log-group-name /<APP_NAME>/app \
  --log-stream-name $(aws logs describe-log-streams \
    --log-group-name /<APP_NAME>/app \
    --order-by LastEventTime --descending \
    --query 'logStreams[0].logStreamName' --output text) \
  --limit 50 \
  --region ap-northeast-1

# ロググループ一覧確認
aws logs describe-log-groups \
  --log-group-name-prefix /<APP_NAME> \
  --region ap-northeast-1
```

**EC2上でのリアルタイム確認（デバッグ時）：**

```bash
# Dockerアプリのログ
docker-compose logs -f app

# Nginxのログ
docker-compose logs -f nginx

# システムログ
sudo journalctl -u docker
```

### 8-4. EC2の再起動時の確認事項

- Docker・Nginx・アプリが `restart: unless-stopped` で自動起動されること
- Elastic IPが引き続き割り当てられていること（変更なし）

---

## 9. 費用見積もり

| サービス | 単価 | 月額目安 |
|---------|------|---------|
| EC2 t4g.micro | $0.0084/時間 | ~$6 |
| RDS db.t4g.micro | $0.016/時間 + $0.115/GB/月（20GB） | ~$14 |
| Elastic IP | EC2利用中は無料 | $0 |
| Route 53 | $0.50/ホストゾーン + $0.40/100万クエリ | ~$1 |
| ECR | $0.10/GB/月 | ~$0.1 |
| SES | $0.10/1000通 | $0（未実装のため送信なし） |
| CloudWatch Logs | $0.76/GB（取り込み）+ $0.033/GB（保存） | ログ量による、少量なら数十円程度 |
| Certbot（Let's Encrypt） | 無料 | $0 |
| **合計** | | **~$21/月〜** |

> EC2の無料枠は t2.micro のみ対象のため、t4g.micro は対象外。

---

## 10. TODO / 今後の拡張

- [ ] メール送信（SES）の実装とサンドボックス解除申請
- [ ] IAMポリシーを最小権限に絞る
- [x] CloudWatch Logs でログ転送・保存を設定
- [ ] CloudWatch でメトリクス監視・アラートを追加
- [ ] デプロイスクリプトの自動化（GitHub Actions等）
- [ ] バックアップ方針の策定（AMIスナップショット等）
