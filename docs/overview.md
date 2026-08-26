# アプリ概要

## 目的

このリポジトリは、複数のアプリケーションを素早く開発するためのテンプレートである。frontend（Vite + React + TypeScript）・backend（Hono + Drizzle ORM + PostgreSQL）・frontend/backend共通の型定義（`shared/`）を一式備えており、新しいアプリを作る際はこのテンプレートを元にする。

コーディング規約・ディレクトリ構成などの詳細は `.claude/CLAUDE.md` を参照。インフラ構成・デプロイ手順は `docs/infra/` を参照。

---

## 認証方式

kids-log は、**ローカル開発環境と本番環境で認証方式が異なる。**

| 環境 | 認証方式 |
|---|---|
| ローカル開発 | このアプリ自身が持つ認証機能（backend の `/api/v1/auth/*`）を使用する |
| 本番 | Gatekeeper（複数アプリのユーザー・権限・認証を一元管理する**別アプリ**）による SSO 認証を使用する |

Gatekeeper 自体もこのテンプレートを元に構築された、認証基盤専用の別アプリである（このアプリと同じリポジトリ構成だが、デプロイ先・ドメインは別）。

---

## ローカル環境での認証

ローカル開発では Gatekeeper には接続せず、このアプリの backend が持つ認証機能（JWT、`hono/jwt`）のみで完結する。

| Method | Path | 説明 |
|---|---|---|
| POST | `/api/v1/auth/signup/request` | サインアップトークン発行 |
| POST | `/api/v1/auth/signup` | サインアップ実行 |
| POST | `/api/v1/auth/signin` | サインイン |
| POST | `/api/v1/auth/refresh` | トークンリフレッシュ |
| POST | `/api/v1/auth/signout` | サインアウト |
| POST | `/api/v1/auth/password-reset/request` | パスワードリセットトークン発行 |
| POST | `/api/v1/auth/password-reset` | パスワードリセット実行 |

サインアップ・パスワードリセットのトークンはメール送信せず API レスポンスで直接返す（開発時にメール送信基盤が不要）。本番のサインアップ・パスワードリセットは Gatekeeper が担うため、このアプリはメール送信基盤を持たない。詳細は `docs/api/` の各エンドポイント仕様書を参照。

本番環境（`NODE_ENV=production`）では上記の `/api/v1/auth/*` エンドポイントはルーティングに登録されず、すべて 404 を返す（認証は Gatekeeper に委譲するため）。

---

## 本番環境での認証（Gatekeeper 経由の SSO）

### 概要

本番環境ではこのアプリ自身のサインイン・サインアップ画面は使用せず、Cookie の共有（`domain=.example.com`）を使ったシンプルな SSO で Gatekeeper に認証を委譲する。

```
ユーザー
  │
  │ 1. 未認証で app1.example.com（このアプリ）にアクセス
  ▼
app1.example.com
  │
  │ 2. gatekeeper.example.com/auth/sign-in にリダイレクト
  ▼
gatekeeper.example.com/auth/sign-in
  │
  │ 3. サインイン成功 → Cookie を発行（domain=.example.com）
  ▼
gatekeeper.example.com/portal  ← アプリ一覧（ポータル）
  │
  │ 4. 権限のあるアプリ一覧から本アプリへ遷移
  ▼
app1.example.com（Cookie を自動送信）
```

このアプリ自身はサインイン・サインアップ・パスワードリセット画面を持たず、未認証時は Gatekeeper の画面へリダイレクトするだけでよい。

### Cookie 設定

| 項目 | 値 |
|---|---|
| Cookie 名（アクセストークン） | `access_token` |
| Cookie 名（リフレッシュトークン） | `refresh_token` |
| `httpOnly` | `true` |
| `secure` | `true`（HTTPS のみ） |
| `sameSite` | `strict` |
| `domain` | `.example.com`（本番、Gatekeeper とこのアプリ間で共有） / 未設定（開発） |

このアプリの `COOKIE_DOMAIN` 環境変数は使用しない（Cookie を発行するのは Gatekeeper 側のため）。設定が必要な項目は `docs/infra/env.md` を参照。

### ロール

ロールは `ADMIN`（管理者）/ `MEMBER`（一般ユーザー）の2種類。ロールはアプリケーションに属し、アプリをまたいで共有されない（同じユーザーでもアプリごとに異なるロールを持てる）。マスターデータ管理系 API（`/api/v1/master_*`）は `ADMIN` のみ利用でき、それ以外は両ロールで利用できる。

### JWT ペイロード

Gatekeeper が発行するアクセストークンには権限情報が埋め込まれている。

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "roles": [
    { "appId": "app-uuid-1", "roleId": "role-uuid-1", "roleType": "ADMIN" },
    { "appId": "app-uuid-2", "roleId": "role-uuid-2", "roleType": "MEMBER" }
  ],
  "iat": 1234567890,
  "exp": 1234567890
}
```

このアプリは `roles` のうち自身の `appId`（環境変数 `GATEKEEPER_CLIENT_APP_ID`）に対応するエントリだけを見て、その `roleType`（`ADMIN`/`MEMBER`）で画面・API の権限判定を行う。

### JWT 検証（Introspection API）

このアプリの backend は JWT を自前で検証せず、Gatekeeper の Introspection API に問い合わせて検証する（このアプリ自身は `JWT_SECRET` を持たず、秘密鍵のローテーションも Gatekeeper 側だけで完結する）。接続先は環境変数 `GATEKEEPER_BASE_URL` で指定する（詳細は `docs/infra/env.md` を参照）。

```
POST {GATEKEEPER_BASE_URL}/api/v1/auth/introspect
Authorization: Bearer <access_token>

→ 200: { data: { userId, email, roles: [{ appId, roleId, roleType }] } }
→ 401: トークン無効・期限切れ
```

自アプリ（`GATEKEEPER_CLIENT_APP_ID`）に対応するロールが `roles` に含まれない場合は 403（このアプリの利用権限が無い）として扱う。Introspection が 401 を返した場合のみ 401、それ以外の非200（5xx・429等、Gatekeeper側の障害）は 500 として扱う。

### フロントエンドのセッション確認・未認証時のリダイレクト

`access_token` Cookie は `httpOnly` のため、フロントエンドの JavaScript から中身を直接読むことはできない。そのため未認証状態の検知は **プロアクティブ方式** を採用する：保護ルートを描画する前に `GET /api/v1/session` を呼び、レスポンスで認証状態を判定する（`frontend/src/components/common/RequireAuth.tsx`）。

`/api/v1/session`・`/api/v1/session/redirect` は **`production` でのみルーティングに登録する**（それ以外の環境では 404）。ローカル開発では自前の認証機能（`/api/v1/auth/*`）で認証状態を判定できるため、これらを呼び出す必要がない。`/api/v1/auth/*` が本番で未登録なのとちょうど対になる。

- 200 → セッション情報（`id`/`email`/`role`）を取得し、ページを描画する
- 401 → `apiFetch`（`frontend/src/lib/api/client.ts`）が `GET /api/v1/session/redirect` へブラウザ全体を遷移させる。このエンドポイントは Gatekeeper のサインイン画面へ 302 リダイレクトする。フロントエンドは Gatekeeper の URL を一切知る必要がない（ローカル開発では未認証時に自前の `/sign-in` へフロントエンド側で遷移する）
- 403 → 認証済みだがこのアプリの利用権限が無い状態。リダイレクトはせず「このアプリを利用する権限がありません」を表示する（Gatekeeperへリダイレクトすると無限ループになるため）
- それ以外（500・ネットワーク断等）→ 「エラーが発生しました。しばらくしてから再度お試しください」と再読み込みボタンを表示する（無限ローディングにしない）

取得したセッション情報（`role`）は `SessionProvider`（`frontend/src/contexts/SessionContext.tsx`）経由で配下のページに渡され、`SideMenu` はこれを見て `ADMIN` 以外には「マスターデータ管理」リンクを表示しない。ただし直接URLアクセスに対する最終的な権限チェックは常にバックエンド（`requireAdmin()`）が行う。

**サイレントリフレッシュは存在しない**: Gatekeeper 本体を調査した結果、クライアントアプリ向けの自動トークン更新機構は無い（Gatekeeper自身の `/api/v1/auth/refresh` は Cookie 前提で CORS 未対応、Gatekeeper自身のフロントエンドでも未使用）。`access_token` が失効した場合は次の API 呼び出しで 401 になり、上記のリダイレクトフローで Gatekeeper のサインインからやり直すことになる。

本番環境ではこのアプリ自身の `/sign-in`・`/sign-up`・`/reset-password` 画面もビルドから除外される（`frontend/src/routes.tsx`）。

### 事前登録が必要な設定

このアプリを本番投入する際は事前に Gatekeeper 側（ADMIN権限）へ以下を登録しておく必要がある。

1. `PUT /api/v1/apps` でアプリを登録する（`name`・`origin`・`roles[]`（`ADMIN`/`MEMBER` の2件、それぞれ `name`+`roleType` を指定）が必須）。レスポンスは `data: null` で `app_id` を直接返さないため、登録後に別途一覧取得等で `app_id` を確認し、`GATEKEEPER_CLIENT_APP_ID` に設定する
2. 登録しただけではどのユーザーもこのアプリのロールを持たないため、対象ユーザーへ個別にロールを割り当てる（Gatekeeper側の権限割り当て機能）。未割り当てのユーザーは Introspection のレスポンスに本アプリ分の `roles` が含まれず、`requireAuth()` から 403 になる

> **注意（CORS）**: Gatekeeper に CORS 制御用ミドルウェアは現状実装されていない。また本アプリの Introspection 呼び出しはブラウザ経由ではなく backend から Gatekeeper への サーバー間通信のため、そもそもブラウザの CORS 制約を受けない。そのため origin の登録自体は上記 `PUT /api/v1/apps` のスキーマ上必須項目ではあるものの、現時点では CORS 許可の実効性は持たない。

> **⚠️ 既知のブロッカー**: 2026-07-20 時点で Gatekeeper の `POST /api/v1/auth/introspect` レスポンスは `roles[]` に `roleType` を含めていない（`appId`/`roleId` のみ）。本アプリの `verifyViaGatekeeper()`（`backend/src/middleware/auth.ts`）は `roleType` を必須とする zod スキーマでレスポンスを検証しているため、Gatekeeper 側で `roleType` を返すよう対応するまでは本番の認証済みリクエストが全て 500 になる。本番投入前に Gatekeeper 側のこの対応が完了していることを確認すること。

---

## 関連ドキュメント

| 種別 | 場所 |
|---|---|
| API 仕様書 | `docs/api/` |
| DB 仕様書 | `docs/db/` |
| 画面仕様書 | `docs/screens/` |
| インフラ・デプロイ手順 | `docs/infra/` |
