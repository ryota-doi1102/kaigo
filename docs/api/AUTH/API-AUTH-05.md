# サインアウト

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-05 |
| メソッド | POST |
| パス | /api/v1/auth/signout |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` 以外（本番ではルーティングに登録されず 404） |
| 概要 | リフレッシュトークンを無効化しサインアウトを実行するAPI |

## リクエスト

### リクエストボディ

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| refreshToken | string | ✓ | - | 255文字 | UUID v4形式 | リフレッシュトークン |

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 200 | サインアウト成功 |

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
| 401 | UNAUTHORIZED | トークンが無効です | 存在しないトークン・無効化済み・有効期限切れ |
| 422 | VALIDATION_ERROR | リフレッシュトークンを入力してください | refreshToken が未入力 |
| 422 | VALIDATION_ERROR | UUID v4形式で入力してください | refreshToken が UUID v4形式でない |
| 422 | VALIDATION_ERROR | リフレッシュトークンは255文字以内で入力してください | refreshToken が255文字超 |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | サーバー内部エラー |

```json
{
  "status_code": 401,
  "is_success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "messages": ["トークンが無効です"]
  }
}
```

## 処理フロー

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインアウト処理開始 | - | - | - | INFO | `サインアウト処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| バリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| バリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| `refresh_tokens` テーブルからトークンを検索し、有効性（存在・未失効・有効期限内）を確認する（失敗時） | 401 | `UNAUTHORIZED` | `トークンが無効です` | ERROR | `リフレッシュトークン検証失敗` { reason } |
| `refresh_tokens` テーブルからトークンを検索し、有効性（存在・未失効・有効期限内）を確認する（成功時） | - | - | - | DEBUG | `トークン検証成功` |
| refreshToken の `revoked_at` を現在時刻で更新して無効化する（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `DB書き込み失敗` { message } |
| refreshToken の `revoked_at` を現在時刻で更新して無効化する（成功時） | - | - | - | DEBUG | `DB書き込み成功` |
| 200 を返す | 200 | - | - | INFO | `サインアウト完了` |

```mermaid
flowchart TD
    A[POST /api/v1/auth/signout] --> B([INFO: 処理開始])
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
    DD --> E[リフレッシュトークン検証]
    E --> EC{トークン検証結果}
    EC -->|失敗| EE([ERROR: トークン検証失敗])
    EE --> EER[401 UNAUTHORIZED]
    EC -->|成功| ED([DEBUG: トークン検証成功])
    ED --> F[トークン無効化]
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

- shared/schemas/auth.ts の refreshSchema

## 備考

- accessToken はサーバー側で無効化できないため、フロントエンド側で破棄する
- accessToken が切れていてもサインアウトは実行できる（accessToken ではなく refreshToken で認証するため）
- refreshToken を無効化することでローテーションによる新規発行を防ぐ
- JWTの性質上、accessToken は有効期限が切れるまでサーバー側で無効化できない。サインアウト後もaccessTokenの有効期限内（`JWT_ACCESS_EXPIRES_IN`。既定 2400 秒 = 40分）は技術的にAPIを叩ける状態が続くため、フロントエンドがサインアウト時にメモリ・CookieからaccessTokenを即時削除する