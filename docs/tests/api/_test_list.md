# API テスト仕様書一覧

## ルール

- ID は API 仕様書（`docs/api/`）の API ID と同一にする
- ID は廃止しても再利用しない（永久欠番）
- 層ごとの仕様書は `route/{リソース}/` と `service/{リソース}/` に配置する
- 層の列は作成済みなら ✅、未作成なら `-` を記載する

## 認証（AUTH）

| ID | メソッド | パス | ルート層 | サービス層 | 説明 |
|---|---|---|---|---|---|
| API-AUTH-01 | POST | /api/v1/auth/signup/request | ✅ | ✅ | サインアップトークン発行 |
| API-AUTH-02 | POST | /api/v1/auth/signup | ✅ | ✅ | サインアップ |
| API-AUTH-03 | POST | /api/v1/auth/signin | ✅ | ✅ | サインイン |
| API-AUTH-04 | POST | /api/v1/auth/refresh | ✅ | ✅ | トークンリフレッシュ |
| API-AUTH-05 | POST | /api/v1/auth/signout | ✅ | ✅ | サインアウト |
| API-AUTH-06 | POST | /api/v1/auth/password-reset/request | ✅ | ✅ | パスワードリセットトークン発行 |
| API-AUTH-07 | POST | /api/v1/auth/password-reset | ✅ | ✅ | パスワードリセット |

## セッション（SESSION）

| ID | メソッド | パス | ルート層 | サービス層 | 説明 |
|---|---|---|---|---|---|
| API-SESSION-01 | GET | /api/v1/session | ✅ | ✅ | セッション情報取得 |
| API-SESSION-02 | GET | /api/v1/session/redirect | ✅ | ✅ | サインイン画面へのリダイレクト |
