# パスワードリセット実行

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-07 |
| メソッド | POST |
| パス | /api/v1/auth/password-reset |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` 以外（本番ではルーティングに登録されず 404） |
| 概要 | リセットトークンを使ってパスワードを更新するAPI |

## リクエスト

### リクエストボディ

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| token | string | ✓ | - | 255文字 | UUID v4形式 | パスワードリセットトークン |
| password | string | ✓ | 8文字 | 255文字 | 半角英数字（大文字・小文字・数字各1文字以上） | 新しいパスワード |

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 200 | パスワードリセット成功 |

```json
{
  "status_code": 200,
  "is_success": true,
  "data": null
}
```

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 400 | BAD_REQUEST | リクエストの形式が正しくありません | JSONが壊れている等 |
| 401 | UNAUTHORIZED | トークンが無効または期限切れです | トークンが存在しない・失効済み・使用済み・期限切れ |
| 404 | NOT_FOUND | ユーザーが見つかりません | 対応するユーザーが退会済み等 |
| 422 | VALIDATION_ERROR | トークンを入力してください | token が未入力 |
| 422 | VALIDATION_ERROR | UUID v4形式で入力してください | token が UUID v4形式でない |
| 422 | VALIDATION_ERROR | トークンは255文字以内で入力してください | token が255文字超 |
| 422 | VALIDATION_ERROR | パスワードを入力してください | password が未入力 |
| 422 | VALIDATION_ERROR | パスワードは8文字以上で入力してください | password が8文字未満 |
| 422 | VALIDATION_ERROR | パスワードは255文字以内で入力してください | password が255文字超 |
| 422 | VALIDATION_ERROR | 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください | password がパターン不一致 |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | サーバー内部エラー |

## 処理フロー

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| パスワードリセット処理開始 | - | - | - | INFO | `パスワードリセット処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| `passwordResetSchema` でバリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| `passwordResetSchema` でバリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| `password_reset_tokens` テーブルからトークンを取得し、有効性（存在・未失効・未使用・有効期限内）を確認する（失敗時） | 401 | `UNAUTHORIZED` | `トークンが無効または期限切れです` | ERROR | `トークン検証失敗` { reason } |
| `password_reset_tokens` テーブルからトークンを取得し、有効性（存在・未失効・未使用・有効期限内）を確認する（成功時） | - | - | - | DEBUG | `トークン検証成功` |
| トークンのメールアドレスから `users` テーブルのユーザーを取得する（退会済み除く）（失敗時） | 404 | `NOT_FOUND` | `ユーザーが見つかりません` | ERROR | `ユーザーが見つかりません` { email } |
| トークンのメールアドレスから `users` テーブルのユーザーを取得する（退会済み除く）（成功時） | - | - | - | DEBUG | `DB検索成功` |
| 新しいパスワードを bcrypt でハッシュ化する | - | - | - | DEBUG | `パスワードハッシュ化完了` |
| トランザクション内で `users` のパスワードハッシュ更新・`password_reset_tokens` の `used_at` 更新・`refresh_tokens` の全失効を実行する（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `DB書き込み失敗` { message } |
| トランザクション内で `users` のパスワードハッシュ更新・`password_reset_tokens` の `used_at` 更新・`refresh_tokens` の全失効を実行する（成功時） | - | - | - | DEBUG | `DB書き込み成功` |
| 200 を返す | 200 | - | - | INFO | `パスワードリセット完了` { email } |

```mermaid
flowchart TD
    A[POST /api/v1/auth/password-reset] --> B([INFO: 処理開始])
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
    DD --> E[リセットトークン検証]
    E --> EC{トークン検証結果}
    EC -->|失敗| EE([ERROR: トークン検証失敗])
    EE --> EER[401 UNAUTHORIZED]
    EC -->|成功| ED([DEBUG: トークン検証成功])
    ED --> F[ユーザー検索]
    F --> FC{ユーザー存在チェック}
    FC -->|存在しない| FE([ERROR: ユーザーが見つからない])
    FE --> FER[404 NOT_FOUND]
    FC -->|存在する| FD([DEBUG: DB検索成功])
    FD --> G[パスワードハッシュ化]
    G --> GD([DEBUG: パスワードハッシュ化完了])
    GD --> H[パスワード更新・トークン失効・リフレッシュトークン全失効（トランザクション）]
    H --> HC{DB 書き込み結果}
    HC -->|失敗| HE([ERROR: DB失敗])
    HE --> HER[500 INTERNAL_SERVER_ERROR]
    HC -->|成功| HD([DEBUG: DB書き込み成功])
    HD --> I([INFO: 処理終了])
    I --> J[200 OK]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class CER,DER,EER,FER,HER error
    class C,D,E,F,G,H action
    class CC,DC,EC,FC,HC check
    class A,J term
```

## 使用するスキーマ

- shared/schemas/auth.ts の passwordResetSchema

## 備考

- パスワードリセット後は既存のリフレッシュトークンをすべて失効させる（セキュリティ）
- リセット後はサインイン画面へリダイレクトする
