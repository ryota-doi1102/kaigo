# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# ルートで実行
npm run dev            # frontend + backend を同時起動
npm run dev:frontend   # frontend のみ起動
npm run dev:backend    # backend のみ起動
npm run build          # frontend production ビルド
npm run lint           # リポジトリ全体の Biome チェック（frontend・backend・shared・e2e）
npm run lint:fix       # Biome の自動修正
npm run shared:check   # shared TypeScript 型チェック
npm run e2e:check      # e2e TypeScript 型チェック
npm run openapi:lint   # OpenAPI の検証（ルールは redocly.yaml）
npm run openapi:bundle # OpenAPI を単一ファイルへバンドル生成（docs/api/openapi/openapi.bundle.yaml）
npm run spellcheck     # スペルチェック
npm run e2e            # E2E テスト実行
npm run db:reset       # DB をリセット（backend へ委譲）
npm run claude         # Claude Code CLI 起動（.env 変数を注入）
```

frontend のテストは Vitest + @testing-library/react を使用する（`frontend/` で `npm run test:run`）。

## Frontend Architecture

**Stack**: Vite + React 19 + TypeScript (strict mode), ES2023 target.

**Entry point**: `index.html` → `src/main.tsx` → `src/App.tsx`

**Styling**: Tailwind CSS + shadcn/ui。カスタム CSS ファイルは作成しない。

**State**: Local React hooks（`useState`）+ React Router（`react-router-dom`）。グローバル状態管理ライブラリは使用しない。

## Environment Variables

2つの example ファイルがある。どちらも `cp <example> .env` でコピーして使う：

| ファイル | 用途 | コピーコマンド |
|---------|------|--------------|
| `.env.local.example` | ローカル開発（devcontainer） | `cp .env.local.example .env` |
| `.env.production.example` | 本番（EC2 の `/app/`） | `cp .env.production.example .env` |

`.env` は全パッケージで共有される — backend スクリプトは `dotenv -e ../.env` で読み込む。`npm run claude` も同じ `.env` から `ANTHROPIC_API_KEY` を注入する。**`VITE_` プレフィックスは付けない** — ブラウザバンドルに露出する。

---

## frontend コーディング規約

詳細は `/coding:screen` を参照。
規約ファイル: `docs/rules/coding/screen.md`

### 主なルール（抜粋）

- TypeScript strict モード・`any` 禁止（`unknown` を使う）
- コンポーネントは `const`（アロー関数）・`named export`
- フォームは React Hook Form + zod
- スタイルは Tailwind CSS のみ（カスタム CSS 禁止）
- 共通型は `@shared/types/` を優先使用
- Linter / Formatter は Biome を使用
- 画面仕様書は `docs/screens/{リソース}/SCR-XXX-YY.md` で管理する（例: `docs/screens/AUTH/SCR-AUTH-01.md`）。画面・フックを変更した場合は対応する仕様書を合わせて更新する

---

## backend コーディング規約

各規約は以下のコマンドで参照する：

- 共通（TypeScript・ディレクトリ構成）: `/common:backend`
- API 実装: `/coding:api`
- DB 実装: `/coding:db`
- Unit テスト: `/common:test`
- コメント・ロギング: `/common:comment-logging`
- バリデーション: `/common:validation`

規約ファイル: `docs/rules/coding/` / `docs/rules/common/`

---

## テスト分類

テストは**実装の区分**で5つに分かれ、各分類の中を**層**で分ける。
種別一覧・モック境界・ID 体系・TC 番号体系は `/common:test`（`docs/rules/common/test.md`）が唯一の真実source。

| 分類 | 層 | ID | コマンド |
|---|---|---|---|
| db | スキーマ / リポジトリ | `DB-{リソース}-{連番2桁}` | `/test:db`・`/test-spec:db`・`/review:db-test` |
| api | ルート / サービス | `API-{リソース}-{連番2桁}` | `/test:api`・`/test-spec:api`・`/review:api-test` |
| screen | ロジック / システム | `SCR-{リソース}-{連番2桁}` | `/test:screen`・`/test-spec:screen`・`/review:screen-test` |
| common | backend / frontend | `COMMON-BE-{連番2桁}` / `COMMON-FE-{連番2桁}` | `/test:common`・`/test-spec:common`・`/review:common-test` |
| scenario | —（層なし） | `SCENARIO-{連番2桁}` | `/test:scenario`・`/test-spec:scenario`・`/review:scenario-test` |

**ID は対応する仕様書の ID を流用する。** `/test:db DB-AUTH-01` のように、**ID ひとつで分類内の全層**の実装・レビューを実行できる（common のみ独自採番）。

シナリオテストは Playwright を使い、テストファイルは `e2e/specs/` で管理する。

---

## レビュー

種別に応じたコマンドでドキュメント・実装を総合レビューする。

```
/review:api  <対象ファイルパスまたはID>   # API 仕様書・実装
/review:db   <対象ファイルパスまたはID>   # DB 仕様書・スキーマ
/review:screen <対象ファイルパスまたはID> # 画面仕様書・フロントエンド実装
```

以下の4観点を一括チェックする：
1. **ドキュメントの不備** — 規約フォーマット・必須セクション・一覧登録
2. **実装の不備** — コーディング規約・型安全性・ディレクトリ構成
3. **整合性** — ドキュメントと実装の内容一致
4. **影響範囲** — 変更に連動すべきファイルの反映漏れ

---

## shared モジュール

フロントエンド・バックエンド共通のコードは `shared/` で管理する。

### 追加するもの

- 型定義（`types/`）
- Zod バリデーションスキーマ（`schemas/`）
- 定数・Enum（`constants/`）
- 副作用のないユーティリティ関数（`utils/`）

### 追加しないもの

- UI コンポーネント
- DB 接続・クエリ
- 認証ミドルウェア
- 環境変数に依存するコード

### インポート方法

```ts
import { signinFormSchema } from '@shared/schemas/auth'
import type { ApiResponse } from '@shared/types/api'
```

### 型チェック

```bash
npm run shared:check   # ルートで実行
```

---

## Backend

### Tech Stack

- **Runtime**: Node.js
- **Framework**: Hono + @hono/node-server
- **Language**: TypeScript (strict mode), ES2023 target
- **ORM**: Drizzle ORM
- **DB**: PostgreSQL 16 (via Docker)
- **Test**: Vitest + @vitest/coverage-v8
- **Logging**: LogTape（`backend/src/lib/logger.ts` の `getAppLogger`）
- **Auth**: JWT (hono/jwt)

### Setup

```bash
# 1. 依存関係インストール
npm install

# 2. 環境変数を設定
cp .env.local.example .env

# 3. マイグレーション実行
npm run db:migrate --workspace=backend
```

### Commands (backend/ で実行)

```bash
npm run dev            # tsx watch で開発サーバー起動（port 3000）
npm run build          # tsc でビルド（dist/）
npm run test           # Vitest でテスト実行（watch モード）
npm run test:run       # Vitest でテスト実行（1回・CI用）
npm run test:coverage  # カバレッジ付きテスト
npm run db:generate    # Drizzle マイグレーションファイルを生成
npm run db:migrate     # マイグレーション実行
npm run db:seed        # シードデータ投入
npm run db:studio      # Drizzle Studio（DB ブラウザ）起動
```

DB リポジトリ層のテストは実 DB に接続するため、テスト用 DB `app_db_test` が必要。作成手順は `docs/rules/test/db.md` の「テスト用 DB」を参照。

### Root Commands

```bash
npm run dev            # frontend + backend を同時起動（concurrently）
```

### Directory Structure

```
backend/
├── src/
│   ├── index.ts          # エントリーポイント（OpenAPIHono + LogTape 設定）
│   ├── routes/
│   │   ├── health.ts     # GET /health
│   │   ├── auth.ts       # /api/v1/auth/...（production 以外で登録）
│   │   └── session.ts    # /api/v1/session/...（production でのみ登録）
│   ├── middleware/
│   │   ├── auth.ts       # JWT 認証ミドルウェア（requireAuth）
│   │   └── error.ts      # 共通エラーハンドラー・AppError クラス
│   ├── schemas/          # backend 固有のスキーマ拡張
│   ├── services/         # ビジネスロジック（リソース単位でディレクトリ分割）
│   │   ├── authService/    # API-AUTH-01〜07
│   │   └── sessionService/ # API-SESSION-01〜02
│   ├── repositories/     # DB アクセス（テーブル単位でファイル分割）
│   ├── lib/
│   │   └── logger.ts     # LogTape ロガー（getAppLogger）
│   ├── db/
│   │   ├── schema/       # テーブル単位のスキーマ定義（DB-XXX-YY.ts）
│   │   ├── schema.ts     # スキーマの再エクスポート
│   │   ├── index.ts      # DB 接続
│   │   ├── migrate.ts    # マイグレーション実行
│   │   ├── reset.ts      # DB リセット
│   │   └── seed.ts       # シードデータ
│   ├── tests/            # テストファイル（分類・層ごと）
│   │   ├── api/          # route/ ・ service/
│   │   ├── db/           # schema/ ・ repository/
│   │   └── common/       # 共通処理
│   └── types/
│       └── api.ts        # `shared/types/api.ts` の再エクスポート（ErrorCode / ErrorResponse / SuccessResponse）
├── drizzle/              # 生成されたマイグレーションファイル
├── drizzle.config.ts
├── vitest.config.ts
└── tsconfig.json
```

環境変数はリポジトリルートの `.env` を共有する（backend 個別の `.env` は持たない）。

### API URL Rules

すべての API は `/api/v1/` プレフィックスで統一する（バージョニング）。一覧の正は `docs/api/_api_list.md`。

**一部の API は環境によってルーティングに登録されない**（登録されない環境では 404）。分岐は `backend/src/index.ts` のルーティング登録で行い、ハンドラ内に `NODE_ENV` の分岐を持ち込まない。

| Method | Path | 認証 | 有効環境 | 説明 |
|---|---|---|---|---|
| GET | /health | 不要 | 全環境 | ヘルスチェック |
| POST | /api/v1/auth/signup/request | 不要 | production 以外 | サインアップトークン発行 |
| POST | /api/v1/auth/signup | 不要 | production 以外 | サインアップ |
| POST | /api/v1/auth/signin | 不要 | production 以外 | サインイン |
| POST | /api/v1/auth/refresh | 不要 | production 以外 | アクセストークン再発行 |
| POST | /api/v1/auth/signout | 不要 | production 以外 | サインアウト |
| POST | /api/v1/auth/password-reset/request | 不要 | production 以外 | パスワードリセットトークン発行 |
| POST | /api/v1/auth/password-reset | 不要 | production 以外 | パスワードリセット実行 |
| GET | /api/v1/session | JWT 必須 | production のみ | セッション情報取得 |
| GET | /api/v1/session/redirect | 不要 | production のみ | サインイン画面へのリダイレクト |

本番環境の認証は Gatekeeper（ユーザー・権限を一元管理する別アプリ）に委譲するため、`/api/v1/auth/*` は本番で登録されない（詳細: `docs/api/_auth.md`・`docs/overview.md`）。

### Error Response Format

```json
{
  "status_code": 404,
  "is_success": false,
  "error": {
    "code": "NOT_FOUND",
    "messages": ["ユーザーが見つかりません"]
  }
}
```

エラーコード一覧: `BAD_REQUEST` / `UNAUTHORIZED` / `FORBIDDEN` / `NOT_FOUND` / `CONFLICT` / `VALIDATION_ERROR` / `INTERNAL_SERVER_ERROR`

本番環境 (`NODE_ENV=production`) ではスタックトレースを返さない。

### Environment Variables

リポジトリルートの `.env`（`cp .env.local.example .env` で作成）。backend 個別の `.env` は持たない。

```
PORT=3000
DATABASE_URL=postgresql://postgres:password@db:5432/app_db
JWT_SECRET=local_dev_secret
JWT_ACCESS_EXPIRES_IN=2400
JWT_REFRESH_EXPIRES_IN=86400
NODE_ENV=development
```

`DATABASE_URL` のホストは devcontainer 内から見た接続先。ホストから接続する場合は公開ポート `localhost:15432` を使う。

### Swagger UI

開発環境のみ有効（`NODE_ENV !== "production"`）。

- Swagger UI:      http://localhost:3000/ui
- OpenAPIスキーマ: http://localhost:3000/doc
- ルートを追加すると自動でSwagger UIに反映される
