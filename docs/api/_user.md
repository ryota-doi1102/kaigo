# ユーザーデータ（共通）

認証（`docs/api/_auth.md`）と同様に、**ユーザーデータの参照先もローカル開発環境と本番環境で異なる**。各APIの仕様書ではこの差分を重複記載せず、このファイルを参照する。

## 環境ごとの参照先

`NODE_ENV` により参照先が分岐する（認証方式の分岐に連動する。詳細: `docs/overview.md`）。

| 環境 | 参照先 | 取得方法 |
|---|---|---|
| `production` | Gatekeeper（ユーザー・権限を一元管理する**別アプリ**） | `requireAuth()` が呼ぶ Introspection API のレスポンス（`userId` / `email` / `roles`） |
| それ以外（development・test 等） | このアプリの `users` テーブル（DB-AUTH-01） | JWT ペイロードの `sub` をキーに自DBを参照する |

本番環境ではこのアプリの `users` テーブルにレコードは作られない。ユーザーの登録・更新・削除・パスワード変更はすべて Gatekeeper 側で行う（このアプリの `/api/v1/auth/*` は本番ではルーティングに登録されず 404 を返す）。

## 環境別の詳細

### ローカル開発（development・test 等）

| 項目 | 内容 |
|---|---|
| ユーザーID | `users.id`（このアプリが採番する uuid） |
| メールアドレス | `users.email` |
| ロール | `users.role`（`ADMIN` / `MEMBER`） |
| ユーザーの作成・更新 | このアプリの `/api/v1/auth/*`（サインアップ・パスワードリセット等） |

### 本番（production）

| 項目 | 内容 |
|---|---|
| ユーザーID | Gatekeeper が採番した `userId`（uuid）。このアプリの `users.id` ではない |
| メールアドレス | Introspection レスポンスの `email` |
| ロール | Introspection レスポンスの `roles[]` のうち、自アプリ（`GATEKEEPER_CLIENT_APP_ID`）に対応する `roleType` |
| ユーザーの作成・更新 | Gatekeeper 側で行う（このアプリからは行わない） |

## 業務データからのユーザー参照

本番環境ではユーザーの実体が別アプリ（別DB）にあるため、ユーザーを参照する業務テーブルは以下に従う。

- `user_id` は uuid 型で保持し、`users.id` への外部キー制約は張らない。本番では参照先レコードが自DBに存在せず、INSERT が必ず失敗するため
- 現状 `users.id` へ外部キーを張っているのは `refresh_tokens`（DB-AUTH-03）のみ。これはローカル開発環境の認証専用テーブルであり、本番では使用しないため問題ない
- 自DBの `users` テーブルを JOIN してメールアドレス等を取得する実装は本番で成立しない。ユーザー自身の情報が必要な場合は認証コンテキスト（Introspection 由来の値）から取得する
- **リクエスト元本人以外**のユーザー情報（一覧・他ユーザーの表示名等）を取得する手段は現状このアプリには無い（Introspection はトークンの持ち主の情報しか返さない）。そうした機能が必要になった場合は Gatekeeper 側へのユーザー取得API追加と、その呼び出し実装が別途必要になる

## 各APIの仕様書での記載方法

- 「処理フロー」に環境別のユーザー取得処理を書き分けない。認証済みユーザーは「認証コンテキストから取得した `userId`」として扱い、その取得経路の詳細はこのファイルと `docs/api/_auth.md` に委ねる
- 自DBの `users` テーブルへの JOIN を前提とした処理フローは記載しない（上記のとおり本番で成立しないため）
- レスポンスにユーザー自身の `email` / `role` を含める場合、それが認証コンテキスト由来の値であることを備考に記載する

## 備考

- `requireAuth()`（`backend/src/middleware/auth.ts`）はローカルJWT検証（`verifyViaLocalJwt()`）と Gatekeeper 経由の検証（`verifyViaGatekeeper()`）の両方を実装済みで、`NODE_ENV` により切り替わる。`/api/v1/session` 系エンドポイント（`backend/src/routes/session.ts`）も実装済みで、`backend/src/index.ts` で `production` のときのみルーティングに登録される
- 本番環境で Gatekeeper 側のユーザーが削除された場合、このアプリの業務データに残る `user_id` は解決先を失う（外部キー制約が無いため DB 上は残存する）。表示時の欠損ハンドリングは各機能の仕様で個別に定める
