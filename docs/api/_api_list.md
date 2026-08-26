# API一覧

## ルール
- IDは廃止しても再利用しない（永久欠番）
- 新規追加は末尾に追加する
- 関連APIの派生はサブID（API-AUTH-01-1）で対応する

## 権限一覧

| 権限 | 説明 |
|---|---|
| 一般 | 一般ユーザー |
| 管理者 | 管理者ユーザー |

## 認証（AUTH）

`production` 以外の環境でのみ有効（本番の認証は Gatekeeper に委譲するため、ルーティングに登録されず 404）。

| ID | メソッド | パス | 状態 | ファイル | 説明 |
|---|---|---|---|---|---|
| API-AUTH-01 | POST | /api/v1/auth/signup/request | 有効 | docs/api/AUTH/API-AUTH-01.md | サインアップトークン発行 |
| API-AUTH-02 | POST | /api/v1/auth/signup | 有効 | docs/api/AUTH/API-AUTH-02.md | サインアップ |
| API-AUTH-03 | POST | /api/v1/auth/signin | 有効 | docs/api/AUTH/API-AUTH-03.md | サインイン |
| API-AUTH-04 | POST | /api/v1/auth/refresh | 有効 | docs/api/AUTH/API-AUTH-04.md | アクセストークン再発行 |
| API-AUTH-05 | POST | /api/v1/auth/signout | 有効 | docs/api/AUTH/API-AUTH-05.md | サインアウト |
| API-AUTH-06 | POST | /api/v1/auth/password-reset/request | 有効 | docs/api/AUTH/API-AUTH-06.md | パスワードリセットトークン発行 |
| API-AUTH-07 | POST | /api/v1/auth/password-reset | 有効 | docs/api/AUTH/API-AUTH-07.md | パスワードリセット実行 |

## セッション（SESSION）

`production` でのみ有効（それ以外の環境ではルーティングに登録されず 404）。

| ID | メソッド | パス | 状態 | ファイル | 説明 |
|---|---|---|---|---|---|
| API-SESSION-01 | GET | /api/v1/session | 有効 | docs/api/SESSION/API-SESSION-01.md | セッション情報取得 |
| API-SESSION-02 | GET | /api/v1/session/redirect | 有効 | docs/api/SESSION/API-SESSION-02.md | サインイン画面へのリダイレクト |

## 対象外

以下は実装・OpenAPI には存在するが、API 仕様書を作成せず ID も採番しない。

| パス | 理由 |
|---|---|
| `GET /health` | `/api/v1/` 配下でなくリソース区分を持たないヘルスチェックのため、`API-{リソース}-{連番2桁}` の ID 体系に乗らない。定義は `docs/api/openapi/openapi.yaml` を参照 |

