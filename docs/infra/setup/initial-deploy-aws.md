# 初回デプロイ手順 — AWSリソース作成（Step 1〜8）

← [手順書トップ](./overview.md) | 次: [EC2内環境構築](./initial-deploy-ec2.md) →

---

## Step 1: IAM設定

**作業場所：AWSコンソール → IAM**

### 1-1. EC2用IAMロールの作成

1. IAM → **ロール** → **「ロールを作成」**
2. 信頼されたエンティティタイプ：**「AWSのサービス」**
3. ユースケース：**「EC2」** を選択 → **「次へ」**
4. ポリシーのアタッチ画面（後の手順で行うため、ここでは何も選択せず）→ **「次へ」**
5. ロール名：`<APP_NAME>-ec2-role`（例：`gatekeeper-ec2-role`） → **「ロールを作成」**

### 1-2. マネージドポリシーのアタッチ

1. IAM → **ロール** → `<APP_NAME>-ec2-role` を開く
2. **「許可を追加」→「ポリシーをアタッチ」** をクリック
3. 以下のポリシーを検索してチェック → **「許可を追加」**

| ポリシー名 | 用途 |
|-----------|------|
| `AmazonEC2ContainerRegistryReadOnly` | ECRからのイメージpull |

### 1-3. カスタムインラインポリシーの作成

SES・CloudWatch Logs は操作対象リソースを限定するため、インラインポリシーで設定する。

**手順（2ポリシー共通）：**

1. IAM → **ロール** → `<APP_NAME>-ec2-role` を開く
2. **「許可を追加」→「インラインポリシーを作成」** をクリック
3. **「JSON」** タブを選択し、以下の JSON を貼り付け
4. **「次へ」** → ポリシー名を入力 → **「ポリシーを作成」**

---

**`ses-policy`**（`<DOMAIN>` からのメール送信のみ）

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ses:SendEmail",
        "ses:SendRawEmail"
      ],
      "Resource": "arn:aws:ses:ap-northeast-1:*:identity/<DOMAIN>"
    }
  ]
}
```

`<DOMAIN>` は実際に使用するドメイン（例：`gatekeeper.example.com`。`scripts/deploy/deploy.env` の `DOMAIN` と同じ値）に置き換える。

---

**`cloudwatch-logs-policy`**（`/<APP_NAME>/*` へのログ送信のみ）

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
        "logs:DescribeLogStreams"
      ],
      "Resource": [
        "arn:aws:logs:ap-northeast-1:*:log-group:/<APP_NAME>/*",
        "arn:aws:logs:ap-northeast-1:*:log-group:/<APP_NAME>/*:*"
      ]
    }
  ]
}
```

---

**`certbot-dns-route53-policy`**（証明書更新時のDNS-01チャレンジ用。ポート80をホワイトリスト外に開放せずに済むよう、certbotはHTTP-01ではなくRoute 53のTXTレコードでドメイン所有権を検証する）

`<HOSTED_ZONE_ID>` はベースドメイン（例：`example.com`）のRoute 53ホストゾーンIDに置き換える。

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "route53:GetChange",
      "Resource": "arn:aws:route53:::change/*"
    },
    {
      "Effect": "Allow",
      "Action": "route53:ChangeResourceRecordSets",
      "Resource": "arn:aws:route53:::hostedzone/<HOSTED_ZONE_ID>"
    },
    {
      "Effect": "Allow",
      "Action": "route53:ListHostedZones",
      "Resource": "*"
    }
  ]
}
```

> コンソールで EC2 ロールを作成すると、同名のインスタンスプロファイル（`<APP_NAME>-ec2-role`）が自動で作成される。EC2 起動時にこのプロファイルを指定する。

**✅ 確認**

1. IAM → **ロール** → `<APP_NAME>-ec2-role` を開く
2. **「許可」タブ** に以下が表示されていること

| 種別 | 名前 |
|------|------|
| マネージドポリシー | `AmazonEC2ContainerRegistryReadOnly` |
| インラインポリシー | `ses-policy` |
| インラインポリシー | `cloudwatch-logs-policy` |
| インラインポリシー | `certbot-dns-route53-policy` |

---

## Step 2: ECRセットアップ

**作業場所：AWSコンソール → ECR / ローカル（イメージpushのみ）**

### 2-1. リポジトリの作成

1. ECR → **「リポジトリを作成」**
2. 以下を設定して **「リポジトリを作成」**

| 項目 | 値 | 備考 |
|------|-----|------|
| 可視性設定 | プライベート | |
| リポジトリ名 | `<ECR_REPO_NAME>`（例：`gatekeeper`） | |
| プッシュ時にスキャン | 有効 | ONにすると「スキャン設定はリポジトリフィルタリング付きのレジストリレベルの設定に移動されました。それでもONにしますか？」という確認ダイアログが表示される。本プロジェクトはリポジトリが `<ECR_REPO_NAME>` の1つのみでレジストリレベルの設定（フィルタリング）は不要なため、ダイアログでは「それでもONにする」を選択し、このリポジトリ単体でスキャンを有効化する |
| イメージタグのミュータビリティ | ミュータブル | `latest` タグを都度上書きプッシュする運用（Step 2-2・通常デプロイ）のため。イミュータブルにすると再プッシュが失敗する |
| 暗号化設定 | AES-256（デフォルト） | 個人プロジェクトでコストを抑える方針のため、追加コストが発生するKMSは使わない |

3. 作成後、リポジトリの **URI** を控える
   - `123456789012.dkr.ecr.ap-northeast-1.amazonaws.com/<ECR_REPO_NAME>`

### 2-2. Dockerイメージをビルドしてプッシュ

**作業場所：ローカル**（Docker操作のためCLI必須）

初回のみ：`cp scripts/deploy/deploy.env.example scripts/deploy/deploy.env` して値を埋める。

この時点で必要なのは `APP_NAME`・`AWS_REGION`・`AWS_PROFILE`・`AWS_ACCOUNT_ID`・`ECR_REPO_NAME` の5つ。`ELASTIC_IP`（Step 7）・`SSH_KEY_PATH`（Step 5-2）・`DOMAIN` / `WWW_DOMAIN`（Step 8）などは後の Step で確定するため、空のままでよい（各スクリプトは自分が使う変数だけを検証する）。

```bash
./scripts/deploy/build-and-push.sh
```

ECRログイン・`--platform linux/arm64`（t4g は ARM64 のため必須）でのビルド・タグ付け・pushを実行する。内容は [scripts/deploy/build-and-push.sh](../../../scripts/deploy/build-and-push.sh) を参照。

**✅ 確認**

1. ECR → **`<ECR_REPO_NAME>`** リポジトリを開く
2. **「イメージ」タブ** にイメージが表示されていること

---

## Step 3: CloudWatch Logsセットアップ

**作業場所：AWSコンソール → CloudWatch**

### 3-1. ロググループの作成

以下の手順を2回繰り返す（`/<APP_NAME>/app` と `/<APP_NAME>/nginx` の2グループ）。

1. CloudWatch → **「ロググループ」** → **「ロググループを作成」**
2. 以下を設定して **「作成」**

| ロググループ名 | 保持期間 |
|--------------|---------|
| `/<APP_NAME>/app`（例：`/gatekeeper/app`） | 30日 |
| `/<APP_NAME>/nginx` | 30日 |

**✅ 確認**

1. CloudWatch → **「ロググループ」**
2. `/<APP_NAME>/app` と `/<APP_NAME>/nginx` が表示されていること

---

## Step 4: SESセットアップ

**作業場所：AWSコンソール → SES / DNS管理画面**

### 4-1. ドメイン認証

1. SES → **「Verified identities」** → **「Create identity」**
2. 以下を設定

| 項目 | 値 | 備考 |
|------|-----|------|
| Identity type | **Domain** | |
| Domain | `<DOMAIN>`（例：`gatekeeper.example.com`） | |
| デフォルト設定セットの割り当て | **無効**（スキップ） | 高度な送信設定用。不要 |
| テナントに割り当てる | **無効**（スキップ） | SaaS向け機能。不要 |
| カスタム MAIL FROM ドメイン | **無効**（スキップ） | DMARC完全準拠が必要な場合のみ |
| DKIM ID タイプ | **Easy DKIM** | AWS が鍵を自動管理。他の選択肢は不要 |
| DKIM 署名キーの長さ | RSA_2048_BIT（デフォルト） | |
| DNS レコードの Route 53 への発行 | **有効** | Route 53 で取得したドメインのため自動設定される |
| DKIM 署名 | **有効** | メール改ざん防止のため有効のまま |

3. **「Create identity」**

> Route 53 への自動発行が有効のため、DNS レコードの手動追加は不要。

**✅ 確認**

1. SES → **「Verified identities」**
2. `<DOMAIN>` の **Identity status** が **「Verified」** になること（数分〜数十分かかる）

> **注意：** **メール送信は現状未実装**のため、本 Step は実装に備えたドメイン認証の事前準備にあたる（→ [env.md](../env.md#3-5-aws設定sess3)）。実装してメール送信を始める際は、SES がデフォルトでサンドボックスモードである点に注意する。**「Account dashboard」** から送信制限の解除を申請するまでは、SESで検証済みのメールアドレス宛にしか送信できない。

---

## Step 5: EC2セットアップ

**作業場所：AWSコンソール → EC2**

> AWS アカウントには各リージョンにデフォルト VPC が自動作成済みのため、VPC の別途作成は不要。セキュリティグループ・EC2・RDS はすべてデフォルト VPC 内に作成する。

### 5-1. セキュリティグループの作成

1. EC2 → **「セキュリティグループ」** → **「セキュリティグループを作成」**
2. 以下を設定

| 項目 | 値 |
|------|-----|
| VPC | デフォルト VPC |
| セキュリティグループ名 | `<APP_NAME>-sg`（例：`gatekeeper-sg`） |
| 説明 | `Application security group` |

3. **インバウンドルール** を追加

不特定多数からのアクセスを許可せず、利用者（自分・家族など）が実際に接続する環境のIPだけをホワイトリストとして個別に登録する方針。自宅・職場・モバイル回線など、接続元が増えるたびにルールを追加する。

| タイプ | ポート | ソース | 説明 | 用途 |
|--------|--------|--------|------|------|
| SSH | 22 | 自分のIP（`curl ifconfig.me` で確認） | SSH access for administration | 管理用 |
| HTTPS | 443 | 自分のIP（利用する環境ごとに追加） | Application HTTPS traffic | アプリ |
| HTTP | 80 | 自分のIP（利用する環境ごとに追加） | HTTP for HTTPS redirect | HTTPSリダイレクト用 |

> **注意：** SSL証明書の発行・更新（Step 10）はLet's Encryptの検証サーバーが世界中の予測不可能なIPからアクセスするため、`--standalone`（ポート80をLet's Encryptに開放するHTTP-01方式）は本ホワイトリスト方針と両立しない。そのため証明書の検証はRoute 53のDNSレコードで行うDNS-01方式（`--dns-route53`）を使用する。ポート80・443のホワイトリストは、あくまで利用者自身がアプリへアクセスするためのものであり、証明書取得には影響しない。
>
> IPアドレスが変わった場合（自宅回線の再接続、外出先からのアクセスなど）は、都度セキュリティグループのインバウンドルールにその時点のIPを追加する必要がある。頻繁に変わる環境からアクセスする場合は運用負荷が高くなる点に留意する。

4. **アウトバウンドルール** はデフォルトのまま（変更不要）

| タイプ | ポート | 送信先 |
|--------|--------|--------|
| すべてのトラフィック | すべて | `0.0.0.0/0` |

5. **「セキュリティグループを作成」**

### 5-2. キーペアの作成

1. EC2 → **「キーペア」** → **「キーペアを作成」**
2. 以下を設定して **「キーペアを作成」**

| 項目 | 値 |
|------|-----|
| 名前 | `<APP_NAME>-key`（例：`gatekeeper-key`） |
| キーペアのタイプ | RSA |
| プライベートキーのファイル形式 | `.pem` |

3. ダウンロードされた `.pem` ファイルを `~/.ssh/` に移動してパーミッションを変更

```bash
mv ~/Downloads/<APP_NAME>-key.pem ~/.ssh/
chmod 400 ~/.ssh/<APP_NAME>-key.pem
```

### 5-3. EC2インスタンスの起動

1. EC2 → **「インスタンスを起動」**
2. 以下を設定

| 項目 | 値 |
|------|-----|
| 名前 | `<APP_NAME>`（例：`gatekeeper`） |
| AMI | Ubuntu Server 26.04 LTS（最新）**ARM 版** |
| インスタンスタイプ | `t4g.micro` |
| キーペア | `<APP_NAME>-key` |
| セキュリティグループ | `<APP_NAME>-sg` |
| ストレージ | 20GB / gp3 |

3. **「高度な詳細」** を展開 → **「IAMインスタンスプロファイル」** で `<APP_NAME>-ec2-role` を選択
4. **「インスタンスを起動」**

**✅ 確認**

1. EC2 → **「インスタンス」**
2. `<APP_NAME>` のステータスが **「実行中」** になること

---

## Step 6: RDSセットアップ

**作業場所：AWSコンソール → Aurora and RDS**

### 6-1. RDS用セキュリティグループの作成

1. EC2 → **「セキュリティグループ」** → **「セキュリティグループを作成」**
2. 以下を設定

| 項目 | 値 |
|------|-----|
| VPC | デフォルト VPC |
| セキュリティグループ名 | `<APP_NAME>-rds-sg`（例：`gatekeeper-rds-sg`） |
| 説明 | `RDS PostgreSQL security group` |

3. **インバウンドルール** を追加

| タイプ | ポート | ソースタイプ | ソース | 説明 | 用途 |
|--------|--------|------------|--------|------|------|
| PostgreSQL | 5432 | カスタム | `<APP_NAME>-sg` | PostgreSQL access from EC2 only | EC2からのみ許可 |

4. **アウトバウンドルール** はデフォルトのまま（変更不要）

| タイプ | ポート | 送信先 |
|--------|--------|--------|
| すべてのトラフィック | すべて | `0.0.0.0/0` |

5. **「セキュリティグループを作成」**

### 6-2. RDSインスタンスの作成

1. Aurora and RDS → **「データベース」** → **「データベースの作成」**
2. 以下を設定

| 項目 | 値 |
|------|-----|
| 作成方法 | フル設定（「簡単に作成」ではない方） |
| エンジン | PostgreSQL |
| エンジンバージョン | 16系の最新パッチバージョン（一覧はメジャーバージョンの新しい順に並ぶため、先頭の18.x等ではなく`16.`で始まるバージョンの中から一番上のものを選択。ローカル開発環境が`postgres:16`固定のため） |
| テンプレート | 無料利用枠（または本番稼働用） |
| DBインスタンス識別子 | `<APP_NAME>-db`（例：`gatekeeper-db`） |
| マスターユーザー名 | `postgres` |
| マスターパスワード | （安全なパスワードを設定・控える） |
| インスタンスクラス | `db.t4g.micro` |
| ストレージ | 20GB / gp3 |
| マルチAZ | なし |

**接続**

| 項目 | 値 |
|------|-----|
| コンピューティングリソース | EC2 コンピューティングリソースに接続しない（Step 6-1で作成したセキュリティグループを直接指定するため） |
| ネットワークタイプ | IPv4 |
| Virtual Private Cloud (VPC) | デフォルト VPC |
| DB サブネットグループ | `default`（自動選択されたデフォルトのサブネットグループのまま） |
| パブリックアクセス | **なし** |
| VPC セキュリティグループ (ファイアウォール) | 既存のものを選択 |
| 既存の VPC セキュリティグループ | `<APP_NAME>-rds-sg` を追加し、デフォルトで選択されている `default` セキュリティグループは削除する |
| アベイラビリティーゾーン | 指定なし |
| RDS Proxy を作成 | 無効（追加コストがかかるため個人プロジェクトでは不要） |
| 認証機関 - 任意 | デフォルトのまま変更不要 |

**モニタリング**

| 項目 | 値 |
|------|-----|
| Database Insights | 標準（追加コストなし） |
| Performance Insights を有効にする | 有効（保持期間はデフォルトの7日間のまま＝無料枠内） |
| AWS KMS キー（Performance Insights 用） | デフォルト（`aws/rds`） |
| 拡張モニタリングの有効化 | 無効（個人プロジェクトのため継続コストを避ける） |

**追加設定**

| 項目 | 値 |
|------|-----|
| 最初のデータベース名 | `app_db` |
| DBパラメータグループ | デフォルトのまま（`default.postgres16`） |
| 自動バックアップを有効にする | 有効 |
| バックアップ保持期間 | 7日 |
| バックアップウィンドウ | 指定なし（自動選択） |
| 暗号化を有効化 | 有効（デフォルトの AWS 管理キー `aws/rds` を使用。追加コストのかかるカスタマー管理キーは不要） |
| ログのエクスポート | 無効（何も選択しない。個人プロジェクトではCloudWatch Logsへの追加送信コストを避ける。必要になったら後から有効化可能） |
| マイナーバージョン自動アップグレード | 有効（セキュリティパッチを自動適用するため） |
| メンテナンスウィンドウ | 指定なし（自動選択） |
| 削除保護を有効にする | 有効（推奨。誤削除防止。削除する際はコンソールで事前にこの設定を無効化する必要がある点に注意） |

3. **「データベースの作成」**

**✅ 確認（起動完了まで約5〜10分）**

1. Aurora and RDS → **「データベース」**
2. `<APP_NAME>-db` のステータスが **「利用可能」** になること
3. **「接続とセキュリティ」タブ** のエンドポイントを控える
   - 例：`gatekeeper-db.xxxxxxxxx.ap-northeast-1.rds.amazonaws.com`

---

## Step 7: Elastic IP割り当て

**作業場所：AWSコンソール → EC2**

### 7-1. Elastic IPの取得

1. EC2 → **「Elastic IP アドレス」** → **「Elastic IP アドレスを割り当てる」**
2. ネットワークボーダーグループ：`ap-northeast-1` のまま → **「割り当て」**
3. 割り当てられた IP アドレスを控える

### 7-2. EC2インスタンスへの関連付け

1. 割り当てた Elastic IP を選択 → **「アクション」→「Elastic IP アドレスの関連付け」**
2. インスタンス：`<APP_NAME>` を選択 → **「関連付ける」**

**✅ 確認**

1. EC2 → **「インスタンス」** → `<APP_NAME>`
2. **「パブリック IPv4 アドレス」** に Elastic IP が表示されていること

---

## Step 8: Route 53設定

**作業場所：AWSコンソール → Route 53**

### 8-1. Aレコードの追加

`<DOMAIN>` 専用のホストゾーンは作らない（[overview.md](./overview.md#3-管理範囲アプリごと--awsアカウント共通) の通り、ベースドメインのホストゾーンをアプリ間で共通利用する方針のため）。ベースドメイン（例：`example.com`）の既存ホストゾーンに、サブドメインのレコードを追加する。

1. Route 53 → **「ホストゾーン」** → ベースドメイン（例：`example.com`）のホストゾーンを開く
2. **「レコードを作成」** を2回繰り返す

| レコード名 | タイプ | 値 | TTL |
|-----------|--------|-----|-----|
| `<DOMAIN>`（例：`gatekeeper.example.com`） | A | Elastic IP | 300 |
| `www.<DOMAIN>` | A | Elastic IP | 300 |

**✅ 確認（DNS伝播を待つ・数分〜）**

```bash
source scripts/deploy/deploy.env
dig "$DOMAIN" A +short
# → Elastic IPが返ること
```

---

次: [EC2内環境構築（Step 9〜12）](./initial-deploy-ec2.md) →
