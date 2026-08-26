# テスト仕様書 - API-AUTH-03 サインイン

## 対象サービス

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-03 |
| 関数名 | `signin` |
| ファイル | `backend/src/services/authService/API-AUTH-03.ts` |
| 使用するリポジトリ | `userRepository`・`refreshTokenRepository`（`common.ts` 経由） |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | 登録済みのメールアドレスと正しいパスワードで実行する | `{ accessToken, refreshToken }` が返る |
| TC-002 | 正常系で実行する | `accessToken` は JWT 形式（3パート）である |

### 分岐（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | ユーザーが存在しない（退会済みを含む） | 401 を投げる |
| TC-102 | パスワードが一致しない | 401 を投げる |

### 例外（300〜399）

ユーザー不在とパスワード不一致は、情報秘匿のため**同一のエラー**を返す。

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | ユーザーが存在しない | `AppError` / 401 / UNAUTHORIZED / メールアドレスまたはパスワードが正しくありません |
| TC-302 | パスワードが一致しない | `AppError` / 401 / UNAUTHORIZED / メールアドレスまたはパスワードが正しくありません |
| TC-303 | リフレッシュトークンの保存に失敗する | `AppError` / 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |

### 副作用（400〜499）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-401 | 正常系で実行する | `refreshTokenRepository.create` が対象ユーザーの ID で1回呼ばれる |
| TC-402 | ユーザーが存在しない | `refreshTokenRepository.create` が呼ばれない |
| TC-403 | パスワードが一致しない | `refreshTokenRepository.create` が呼ばれない |
