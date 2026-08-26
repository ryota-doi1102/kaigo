# テスト仕様書 - API-AUTH-06 パスワードリセットトークン発行

## 対象サービス

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-06 |
| 関数名 | `requestPasswordReset` |
| ファイル | `backend/src/services/authService/API-AUTH-06.ts` |
| 使用するリポジトリ | `userRepository`・`passwordResetTokenRepository` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | 登録済みのメールアドレスで実行する | `{ token }` が返り、`token` は保存されたトークンと一致する |

### 分岐（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | ユーザーが存在しない（退会済みを含む） | 404 を投げる |

### 例外（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | ユーザーが存在しない | `AppError` / 404 / NOT_FOUND / このメールアドレスのユーザーが見つかりません |
| TC-302 | `create` が `undefined` を返す（INSERT 結果が取得できない） | `AppError` / 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |

### 副作用（400〜499）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-401 | 正常系で実行する | `revokeActiveByEmail` が対象メールアドレスで1回呼ばれる |
| TC-402 | 正常系で実行する | `create` が `email`・UUID v4 形式の `token`・`expiresAt`（24時間後）で1回呼ばれる |
| TC-403 | 正常系で実行する | ユーザー検索が既存トークンの失効より先に呼ばれる |
| TC-404 | ユーザーが存在しない | `revokeActiveByEmail` と `create` が呼ばれない |
