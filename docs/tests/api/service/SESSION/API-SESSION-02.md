# テスト仕様書 - API-SESSION-02 サインイン画面へのリダイレクト

## 対象サービス

| 項目 | 内容 |
|---|---|
| ID | API-SESSION-02 |
| 関数名 | `buildSigninRedirectUrl` |
| ファイル | `backend/src/services/sessionService/API-SESSION-02.ts` |
| 使用するリポジトリ | なし（環境変数のみを参照する） |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `GATEKEEPER_BASE_URL` が末尾スラッシュなしで設定されている | `{ベースURL}/auth/sign-in` が返る |

### 分岐（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `GATEKEEPER_BASE_URL` の末尾にスラッシュが1つある | 末尾スラッシュなしの場合と同じ URL が返る |
| TC-102 | `GATEKEEPER_BASE_URL` の末尾にスラッシュが複数ある | 末尾スラッシュなしの場合と同じ URL が返る |

### 例外（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | `GATEKEEPER_BASE_URL` が未設定 | `AppError` / 500 / INTERNAL_SERVER_ERROR / サーバーエラーが発生しました |
