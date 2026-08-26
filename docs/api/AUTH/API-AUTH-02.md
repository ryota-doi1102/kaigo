# サインアップ

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-02 |
| メソッド | POST |
| パス | /api/v1/auth/signup |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` 以外（本番ではルーティングに登録されず 404） |
| 概要 | サインアップを実行するAPI |

## リクエスト

### リクエストボディ

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| token | string | ✓ | - | 255文字 | UUID v4形式 | サインアップトークン |
| email | string | ✓ | - | 255文字 | email形式 | メールアドレス |
| password | string | ✓ | 8文字 | 255文字 | 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む） | パスワード |
| role | string | ✓ | - | - | `'ADMIN'` または `'MEMBER'` | 権限 |

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 201 | サインアップ成功 |

```json
{
  "status_code": 201,
  "is_success": true,
  "data": {
    "accessToken": "eyJhbGci..."
  }
}
```

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 400 | BAD_REQUEST | リクエストの形式が正しくありません | JSONが壊れている等 |
| 401 | UNAUTHORIZED | トークンが無効または期限切れです | 存在しない・無効化済み・期限切れ・使用済み・メール不一致 |
| 409 | CONFLICT | このメールアドレスは既に登録済みです | メールアドレスの重複 |
| 422 | VALIDATION_ERROR | トークンを入力してください | token が未入力 |
| 422 | VALIDATION_ERROR | UUID v4形式で入力してください | token が UUID v4形式でない |
| 422 | VALIDATION_ERROR | トークンは255文字以内で入力してください | token が255文字超 |
| 422 | VALIDATION_ERROR | メールアドレスを入力してください | email が未入力 |
| 422 | VALIDATION_ERROR | 有効なメールアドレスを入力してください | email が email形式でない |
| 422 | VALIDATION_ERROR | メールアドレスは255文字以内で入力してください | email が255文字超 |
| 422 | VALIDATION_ERROR | 権限を選択してください | role が未入力 |
| 422 | VALIDATION_ERROR | 権限の値が正しくありません | role が `'ADMIN'` / `'MEMBER'` 以外 |
| 422 | VALIDATION_ERROR | パスワードを入力してください | password が未入力 |
| 422 | VALIDATION_ERROR | パスワードは8文字以上で入力してください | password が8文字未満 |
| 422 | VALIDATION_ERROR | パスワードは255文字以内で入力してください | password が255文字超 |
| 422 | VALIDATION_ERROR | 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください | password がパターン不一致 |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | サーバー内部エラー |

## 処理フロー

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインアップ処理開始 | - | - | - | INFO | `サインアップ処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| `signupSchema` でバリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| `signupSchema` でバリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| `signup_tokens` テーブルからトークンを検索し、有効性（存在・未失効・有効期限内・未使用・メールアドレス一致）を確認する（失敗時） | 401 | `UNAUTHORIZED` | `トークンが無効または期限切れです` | ERROR | `トークン検証失敗` { reason } |
| `signup_tokens` テーブルからトークンを検索し、有効性（存在・未失効・有効期限内・未使用・メールアドレス一致）を確認する（成功時） | - | - | - | DEBUG | `トークン検証成功` |
| `users` テーブルにメールアドレスの重複がないか確認する（失敗時） | 409 | `CONFLICT` | `このメールアドレスは既に登録済みです` | ERROR | `メールアドレス重複` { email } |
| `users` テーブルにメールアドレスの重複がないか確認する（成功時） | - | - | - | DEBUG | `重複チェック成功` |
| パスワードを bcrypt でハッシュ化する | - | - | - | DEBUG | `パスワードハッシュ化完了` |
| トランザクション内で `users`（`role` はリクエストの値を使用）テーブルにレコードを作成し、`signup_tokens` の `used_at` を更新する（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `DB書き込み失敗` { message } |
| トランザクション内で `users`（`role` はリクエストの値を使用）テーブルにレコードを作成し、`signup_tokens` の `used_at` を更新する（成功時） | - | - | - | DEBUG | `DB書き込み成功` |
| JWT（accessToken）を発行する | - | - | - | DEBUG | `JWT発行完了` |
| 201 と accessToken を返す | 201 | - | - | INFO | `サインアップ完了` { userId } |

```mermaid
flowchart TD
    A[POST /api/v1/auth/signup] --> B([INFO: 処理開始])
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
    DD --> E[トークン検証]
    E --> EC{トークン検証結果}
    EC -->|失敗| EE([ERROR: トークン検証失敗])
    EE --> EER[401 UNAUTHORIZED]
    EC -->|成功| ED([DEBUG: トークン検証成功])
    ED --> F[メールアドレス重複チェック]
    F --> FC{重複チェック結果}
    FC -->|重複あり| FE([ERROR: メールアドレス重複])
    FE --> FER[409 CONFLICT]
    FC -->|重複なし| FD([DEBUG: 重複チェック成功])
    FD --> G[パスワードハッシュ化]
    G --> GD([DEBUG: パスワードハッシュ化完了])
    GD --> H[ユーザー作成・トークン更新（トランザクション）]
    H --> HC{DB 書き込み結果}
    HC -->|失敗| HE([ERROR: DB失敗])
    HE --> HER[500 INTERNAL_SERVER_ERROR]
    HC -->|成功| HD([DEBUG: DB書き込み成功])
    HD --> I[JWT 発行]
    I --> ID([DEBUG: JWT発行完了])
    ID --> J([INFO: 処理終了])
    J --> K[201 Created]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class CER,DER,EER,FER,HER error
    class C,D,E,F,G,H,I action
    class CC,DC,EC,FC,HC check
    class A,K term
```

## 使用するスキーマ

- shared/schemas/auth.ts の signupSchema

## 備考

- トークンの検証はステップ2〜4で行い、いずれも401を返す
  （トークンが無効な理由をレスポンスに含めないことでセキュリティを高める）
- パスワードは bcrypt でハッシュ化してから保存する（平文保存禁止）
- F07 はトランザクションで行う
  （ユーザー作成・トークン更新のいずれかが失敗した場合はロールバックする）
- accessToken の有効期限は環境変数 JWT_ACCESS_EXPIRES_IN で管理する
