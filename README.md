# template

## プロジェクト構成

```
project/
├── .claude/                  # Claude Code 設定
│   ├── CLAUDE.md             # プロジェクト共通ガイドライン
│   └── commands/             # スラッシュコマンド（サブディレクトリ構造）
│       ├── coding/           # /coding/api, /coding/db, /coding/screen
│       ├── commit/           # /commit/api, /commit/db, /commit/screen, /commit/test
│       ├── common/           # /common/backend, /common/test, /common/e2e, ...
│       ├── review/           # /review/api, /review/db, /review/screen, /review/test
│       ├── spec/             # /spec/api, /spec/db, /spec/screen
│       ├── test/             # /test/api, /test/db, /test/screen
│       └── test-spec/        # /test-spec/api, /test-spec/db, /test-spec/screen
├── docs/
│   ├── api/                  # API 仕様書（API-AUTH-XX）
│   ├── db/                   # DB 仕様書（DB-AUTH-XX）
│   ├── screens/              # 画面仕様書（SCR-XXX-YY/）
│   ├── tests/
│   │   ├── api/              # API テスト仕様書
│   │   ├── e2e/              # E2E テスト仕様書
│   │   └── frontend/         # フロントエンドテスト仕様書
│   └── rules/
│       ├── coding/           # 実装規約
│       ├── spec/             # 仕様書規約
│       ├── test/             # テスト実装規約
│       ├── test-spec/        # テスト仕様書規約
│       └── common/           # 共通規約
├── frontend/                 # React（TypeScript）
├── backend/                  # Hono（TypeScript）
├── shared/                   # フロント・バック共通モジュール
│   ├── types/                # 型定義
│   ├── schemas/              # Zod バリデーションスキーマ
│   ├── constants/            # 定数・Enum
│   └── utils/                # ユーティリティ関数
├── e2e/                      # E2E テスト（Playwright）
├── docker-compose.yml
├── package.json              # ワークスペース管理
└── README.md
```

## 開発環境のセットアップ

```bash
# 依存関係のインストール
npm install

# Docker（PostgreSQL）起動
docker-compose up -d

# 環境変数を設定
cp backend/.env.example backend/.env

# DB マイグレーション
cd backend && npm run db:migrate

# 開発サーバー起動（frontend + backend 同時）
npm run dev
```

## ブランチ pull 後に必要な作業

ブランチを pull した際、以下の変更が含まれている場合は対応する手順が必要です。

### 依存パッケージの変更（`package.json` / `package-lock.json` の差分があるとき）

```bash
# ルートで実行（frontend・backend・shared すべてのパッケージを更新）
npm install
```

### DB スキーマ変更（`backend/drizzle/*.sql` に新しいファイルがあるとき）

```bash
# Docker が起動していることを確認してからマイグレーション実行
docker-compose up -d
cd backend && npm run db:migrate
```

## マイグレーション

### 通常の手順（スキーマを変更したとき）

```bash
# 1. backend/src/db/schema/ を編集する

# 2. マイグレーションファイルを生成する（TTY が必要なので必ずターミナルで実行）
cd backend && npm run db:generate

# 3. マイグレーションを適用する
npm run db:migrate
```

> **注意**: `db:generate` はインタラクティブプロンプトが出るため、CI や非 TTY 環境では実行できません。必ずターミナルで手動実行してください。

### db:generate のプロンプト対応

カラムを追加したとき、Drizzle が「新規カラムか rename か」を聞いてくることがあります。

```
Is xxx column created or renamed from another column?
❯ + xxx    create column
  ~ yyy › xxx  rename column
```

- カラムを **新規追加** した場合 → `create column` を選択
- 既存カラムを **リネーム** した場合 → 該当する `rename column` を選択

### マイグレーションファイルの重複に注意

未適用のマイグレーション（`db:migrate` 未実行のファイル）が残った状態で `db:generate` を実行すると、新しいファイルに未適用分の変更が重複して含まれる場合があります。

**対処法**: 重複している操作を手動で削除し、今回の変更分のみ残す。

```bash
# 例: 0003.sql に 0002.sql の内容が重複している場合
# → 0003.sql から重複行を削除して db:migrate を実行
npm run db:migrate
```

**予防策**: `db:generate` の前に必ず `db:migrate` を実行して未適用ファイルをゼロにする。

### マイグレーションファイルの管理ルール

- 生成されたファイルは手動編集しない（重複除去などやむを得ない場合を除く）
- スキーマ変更とマイグレーションファイルは同一コミットに含める
- 生成ファイルは `backend/drizzle/` に保存される

## shared の使い方

frontend・backend どちらからも `@shared/*` でインポートできます：

```ts
import { createUserSchema } from '@shared/schemas/user'
import type { User } from '@shared/types/user'
import { WORK_TYPES } from '@shared/constants'
```

shared に追加するもの・しないものの基準：

- **追加する**: 型定義・バリデーションスキーマ・定数・純粋なユーティリティ関数
- **追加しない**: UI コンポーネント・DB 接続・認証ロジック・環境変数依存のコード

## 主要コマンド

```bash
# 開発
npm run dev               # frontend + backend 同時起動
npm run docker:up         # PostgreSQL 起動
npm run docker:down       # PostgreSQL 停止
npm run shared:check      # shared の型チェック
npm run openapi:lint      # OpenAPI の検証
npm run openapi:bundle    # OpenAPI を単一ファイルへバンドル生成

# frontend（frontend/ で実行）
npm run lint              # Biome チェック
npm run format            # Biome 自動フォーマット

# backend（backend/ で実行）
npm run test              # Unit テスト（watch モード）
npm run test:run          # Unit テスト（1 回実行・CI 用）
npm run test:coverage     # カバレッジ確認
npm run db:generate       # マイグレーションファイル生成
npm run db:migrate        # マイグレーション実行
npm run db:studio         # Drizzle Studio 起動
```

## コーディング規約

Claude Code スラッシュコマンドで参照できます：

| 対象 | コマンド | 規約ファイル |
|---|---|---|
| backend 共通 | `/common/backend` | `docs/rules/common/backend.md` |
| backend API | `/coding/api` | `docs/rules/coding/api.md` |
| backend DB | `/coding/db` | `docs/rules/coding/db.md` |
| コメント・ログ | `/common/comment-logging` | `docs/rules/common/comment-logging.md` |
| バリデーション | `/common/validation` | `docs/rules/common/validation.md` |
| frontend | `/coding/screen` | `docs/rules/coding/screen.md` |

## 仕様書

| 種別 | ディレクトリ | 規約コマンド |
|---|---|---|
| API 仕様書 | `docs/api/` | `/spec/api` |
| DB 仕様書 | `docs/db/` | `/spec/db` |
| 画面仕様書 | `docs/screens/` | `/spec/screen` |
| API テスト仕様書 | `docs/tests/api/` | `/test-spec/api` |

## テスト

### Unit テスト（backend）

```bash
cd backend
npm run test          # watch モード
npm run test:run      # 1 回実行（CI 用）
npm run test:coverage # カバレッジ確認
```

> DB リポジトリ層のテストは実 DB に接続するため、テスト用 DB `app_db_test` が必要。未作成の場合は `docs/rules/test/db.md` の「テスト用 DB」を参照。

### シナリオテスト（E2E）

複数画面をまたぐ業務フローを Playwright で検証します。**モックを使わないため全層の起動が必要**です。

```bash
# 事前準備（DB 起動 → マイグレーション → フロント・バック起動）
docker compose -f .devcontainer/docker-compose.yml up -d db
npm run db:migrate --workspace=backend
npm run dev

# 実行
npm run e2e       # 全テスト
npm run e2e:ui    # UI モード
```

> 初回は `npx playwright install chromium` でブラウザを取得してください。
> ポートが埋まっている場合は `BACKEND_ORIGIN` / `FRONTEND_PORT` / `E2E_BASE_URL` で上書きできます。

規約: [`docs/rules/test/scenario.md`](docs/rules/test/scenario.md)（実装）・[`docs/rules/test-spec/scenario.md`](docs/rules/test-spec/scenario.md)（仕様書）

## レビュー

種別に応じた `/review/*` コマンドでドキュメント・実装を総合レビューできます：

```
/review/api  API-AUTH-03
/review/db   DB-MAST-01
/review/screen SCR-AUTH-01
/review/test API-AUTH-03
```

チェック内容: ドキュメントの規約準拠 / 実装のコーディング規約 / ドキュメントと実装の整合性 / 影響範囲の反映漏れ
