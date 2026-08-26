# サインアップリクエスト

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-AUTH-01 |
| メソッド | POST |
| パス | /api/v1/auth/signup/request |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` 以外（本番ではルーティングに登録されず 404） |
| 概要 | メールアドレスからサインアップトークンを発行するAPI |

## リクエスト

### リクエストボディ

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| email | string | ✓ | - | 255文字 | email形式 | メールアドレス |

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 201 | トークン発行成功 |

```json
{
  "status_code": 201,
  "is_success": true,
  "data": {
    "token": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
  }
}
```

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 400 | BAD_REQUEST | リクエストの形式が正しくありません | JSONが壊れている等 |
| 422 | VALIDATION_ERROR | メールアドレスを入力してください | email が未入力 |
| 422 | VALIDATION_ERROR | 有効なメールアドレスを入力してください | email が email形式でない |
| 422 | VALIDATION_ERROR | メールアドレスは255文字以内で入力してください | email が255文字超 |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | サーバー内部エラー（DB 障害など） |

## 処理フロー

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインアップリクエスト処理開始 | - | - | - | INFO | `サインアップリクエスト処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| `signupRequestSchema` でバリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| `signupRequestSchema` でバリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| 同一メールアドレスの既存トークンがある場合は `revoked_at` を更新して無効化する | - | - | - | DEBUG | `既存トークンを無効化` { email } |
| `crypto.randomUUID()` でトークンを生成し `signup_tokens` テーブルにレコードを作成する（`expires_at` = 現在時刻 + 24時間）（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `DB書き込み失敗` { message } |
| `crypto.randomUUID()` でトークンを生成し `signup_tokens` テーブルにレコードを作成する（成功時） | - | - | - | DEBUG | `トークン生成・DB保存完了` { email } |
| 201 とトークンをレスポンスで返す | 201 | - | - | INFO | `サインアップトークン発行完了` { email } |

```mermaid
flowchart TD
    A[POST /api/v1/auth/signup/request] --> B([INFO: 処理開始])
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
    DD --> E[既存トークンを無効化]
    E --> ED([DEBUG: トークン無効化])
    ED --> F[トークン生成・DB 保存]
    F --> FC{DB 書き込み結果}
    FC -->|失敗| FE([ERROR: DB失敗])
    FE --> FER[500 INTERNAL_SERVER_ERROR]
    FC -->|成功| FD([DEBUG: DB保存完了])
    FD --> G([INFO: 処理終了])
    G --> H[201 Created + token]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class CER,DER,FER error
    class C,D,E,F action
    class CC,DC,FC check
    class A,H term
```

## 使用するスキーマ

- shared/schemas/auth.ts の signupRequestSchema

## 備考

- トークンは crypto.randomUUID() で生成する（UUID v4形式）
- トークンの有効期限は24時間
- 同一メールアドレスで複数リクエストが来た場合、古いトークンを無効化して新しいトークンを発行する
- フロントエンドはレスポンスの `data.token` を使ってサインアップ画面に遷移する
- このAPIは `production` 以外でのみ有効なため、メール送信は行わない（本番のサインアップは Gatekeeper が担う）
