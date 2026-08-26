# テスト仕様書 - API-AUTH-01 サインアップトークン発行

## 対象サービス

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-01 |
| 関数名 | `requestSignup` |
| ファイル | `backend/src/services/authService/API-AUTH-01.ts` |
| 使用するリポジトリ | `signupTokenRepository` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | 有効なメールアドレスで実行する | `{ token }` が返り、`token` は保存されたトークンと一致する |

### 例外（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | `create` が `undefined` を返す（INSERT 結果が取得できない） | `AppError` / 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |

### 副作用（400〜499）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-401 | 正常系で実行する | `revokeActiveByEmail` が対象メールアドレスで1回呼ばれる |
| TC-402 | 正常系で実行する | `create` が `email`・UUID v4 形式の `token`・`expiresAt` で1回呼ばれる |
| TC-403 | 正常系で実行する | `expiresAt` が実行時刻の24時間後になっている |
| TC-404 | 正常系で実行する | 既存トークンの失効が新規トークンの作成より先に呼ばれる |
