# セッション情報取得

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-SESSION-01 |
| メソッド | GET |
| パス | /api/v1/session |
| 認証 | JWT 必須 |
| 権限 | 一般 / 管理者 |
| 有効環境 | `production` のみ（それ以外の環境ではルーティングに登録されず 404） |
| 概要 | 現在の認証状態とロールを取得するAPI。フロントエンドが保護ルートを描画する前にプロアクティブに呼び出す |

## リクエスト

リクエストパラメータなし

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 200 | 取得成功 |

#### レスポンスボディ

| フィールド名 | 型 | 説明 |
|---|---|---|
| id | string | ユーザーID |
| email | string | メールアドレス |
| role | `"ADMIN"` \| `"MEMBER"` | ロール |

```json
{
  "status_code": 200,
  "is_success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "role": "ADMIN"
  }
}
```

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 401 | UNAUTHORIZED | 認証が必要です / トークンが無効です | 未認証・トークン無効・期限切れ |
| 403 | FORBIDDEN | この操作を行う権限がありません | 本番環境で、このアプリに対するロールが無い |
| 500 | INTERNAL_SERVER_ERROR | 予期せぬエラーが発生しました | Gatekeeper 連携エラー（`docs/api/_auth.md` の共通メッセージに準拠） |

## 処理フロー

認証（JWT検証・Gatekeeper Introspection）の詳細は全API共通のため `docs/api/_auth.md` を参照。本APIは認証状態の取得自体が目的のため、認証の成否を処理フローに含める。

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| セッション情報取得処理開始 | - | - | - | INFO | `セッション情報取得処理開始` |
| 認証を検証する（失敗時） | 401 | `UNAUTHORIZED` | `認証が必要です` / `トークンが無効です` | WARN | （`docs/api/_auth.md` 参照） |
| 認証を検証する（このアプリのロールが無い場合） | 403 | `FORBIDDEN` | `この操作を行う権限がありません` | WARN | （`docs/api/_auth.md` 参照） |
| 認証を検証する（成功時） | - | - | - | DEBUG | `認証検証成功` { userId } |
| 200 とセッション情報を返す | 200 | - | - | INFO | `セッション情報取得完了` { userId } |

```mermaid
flowchart TD
    A[GET /api/v1/session] --> B([INFO: 処理開始])
    B --> C[認証検証]
    C --> CC{認証検証結果}
    CC -->|失敗| CE([WARN: 認証検証失敗])
    CE --> CER[401 UNAUTHORIZED]
    CC -->|権限なし| CF([WARN: 権限エラー])
    CF --> CFR[403 FORBIDDEN]
    CC -->|成功| CD([DEBUG: 認証検証成功])
    CD --> D([INFO: 処理終了])
    D --> E[200 OK]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class CER,CFR error
    class C action
    class CC check
    class A,E term
```

## 備考

- 認証の処理フローは `docs/api/_auth.md` を参照。本APIは `production` のみ有効なため、実際に使われる検証方式は Gatekeeper Introspection API のみ
- 本番環境のフロントエンド `RequireAuth`（`frontend/src/components/common/RequireAuth.tsx`）がルート描画前にこのAPIを呼び出す（プロアクティブ方式）
- **`production` 以外ではルーティングに登録しない。** ローカル開発では自前の認証機能（`/api/v1/auth/*`）で認証状態を判定できるため、このAPIを呼び出す必要がない
- レスポンスの `id` / `email` / `role` はすべて認証コンテキスト（Gatekeeper Introspection のレスポンス）由来の値であり、このアプリの `users` テーブルは参照しない（`docs/api/_user.md` 参照）
