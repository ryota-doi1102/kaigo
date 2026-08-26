# サインイン

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-03 |
| メソッド | POST |
| パス | /api/v1/auth/signin |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` 以外（本番ではルーティングに登録されず 404） |
| 概要 | サインインを実行するAPI |

## リクエスト

### リクエストボディ

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| email | string | ✓ | - | 255文字 | email形式 | メールアドレス |
| password | string | ✓ | 8文字 | 255文字 | - | パスワード |

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 200 | サインイン成功 |

```json
{
  "status_code": 200,
  "is_success": true,
  "data": {
    "accessToken": "eyJhbGci...",
    "refreshToken": "3f2504e0-4f89-41d3-9a0c-0305e82c3301"
  }
}
```

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 400 | BAD_REQUEST | リクエストの形式が正しくありません | JSONが壊れている等 |
| 401 | UNAUTHORIZED | メールアドレスまたはパスワードが正しくありません | ユーザー不存在・退会済み・パスワード不一致 |
| 422 | VALIDATION_ERROR | メールアドレスを入力してください | email が未入力 |
| 422 | VALIDATION_ERROR | 有効なメールアドレスを入力してください | email が email形式でない |
| 422 | VALIDATION_ERROR | メールアドレスは255文字以内で入力してください | email が255文字超 |
| 422 | VALIDATION_ERROR | パスワードを入力してください | password が未入力 |
| 422 | VALIDATION_ERROR | パスワードは8文字以上で入力してください | password が8文字未満 |
| 422 | VALIDATION_ERROR | パスワードは255文字以内で入力してください | password が255文字超 |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | サーバー内部エラー |

## 処理フロー

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインイン処理開始 | - | - | - | INFO | `サインイン処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| `signinSchema` でバリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| `signinSchema` でバリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| メールアドレスで `users` テーブルを検索し、存在・未退会・パスワード一致を確認する（失敗時） | 401 | `UNAUTHORIZED` | `メールアドレスまたはパスワードが正しくありません` | ERROR | `認証失敗` { email } |
| メールアドレスで `users` テーブルを検索し、存在・未退会・パスワード一致を確認する（成功時） | - | - | - | DEBUG | `ユーザー認証成功` |
| accessToken（JWT）と refreshToken（UUID v4）を発行し、refreshToken を `refresh_tokens` テーブルに保存する（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `DB書き込み失敗` { message } |
| accessToken（JWT）と refreshToken（UUID v4）を発行し、refreshToken を `refresh_tokens` テーブルに保存する（成功時） | - | - | - | DEBUG | `DB書き込み成功` |
| 200 と accessToken・refreshToken を返す | 200 | - | - | INFO | `サインイン完了` { userId } |

```mermaid
flowchart TD
    A[POST /api/v1/auth/signin] --> B([INFO: 処理開始])
    B --> C[JSON パース]
    C --> CC{パース結果}
    CC -->|失敗| CE([WARN: パース失敗])
    CE --> CER[400 BAD_REQUEST]
    CC -->|成功| CD([DEBUG: JSONパース成功])
    CD --> D[バリデーション]
    D --> DC{バリデーション結果}
    DC -->|失敗| DE([WARN: バリデーション失敗])
    DE --> DER[422 VALIDATION_ERROR]
    DC -->|成功| DD([DEBUG: バリデーション成功])
    DD --> E[ユーザー認証]
    E --> EC{認証結果}
    EC -->|失敗| EE([ERROR: 認証失敗])
    EE --> EER[401 UNAUTHORIZED]
    EC -->|成功| ED([DEBUG: ユーザー認証成功])
    ED --> F[accessToken・refreshToken 発行・DB 保存]
    F --> FC{DB 書き込み結果}
    FC -->|失敗| FE([ERROR: DB失敗])
    FE --> FER[500 INTERNAL_SERVER_ERROR]
    FC -->|成功| FD([DEBUG: DB書き込み成功])
    FD --> G([INFO: 処理終了])
    G --> H[200 OK]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class CER,DER,EER,FER error
    class C,D,E,F action
    class CC,DC,EC,FC check
    class A,H term
```

## 使用するスキーマ

- shared/schemas/auth.ts の signinSchema

## 備考

- accessToken の有効期限は環境変数 JWT_ACCESS_EXPIRES_IN で管理する
- refreshToken の有効期限は環境変数 JWT_REFRESH_EXPIRES_IN で管理する
- 401のエラーメッセージはメアドとパスワードのどちらが誤りかを区別しない
  （セキュリティ配慮）
