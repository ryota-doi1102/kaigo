# サインイン画面へのリダイレクト

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | API-SESSION-02 |
| メソッド | GET |
| パス | /api/v1/session/redirect |
| 認証 | 不要 |
| 権限 | 権限不要 |
| 有効環境 | `production` のみ（それ以外の環境ではルーティングに登録されず 404） |
| 概要 | Gatekeeper のサインイン画面へブラウザ全体をリダイレクトさせるAPI。未認証（401）時にフロントエンドが遷移する |

## リクエスト

リクエストパラメータなし

## レスポンス

### 成功時

| ステータスコード | 説明 |
|---|---|
| 302 | リダイレクト成功 |

| リダイレクト先 |
|---|
| `{GATEKEEPER_BASE_URL}/auth/sign-in` |

### エラー時

共通エラーコード：docs/api/_status_codes.md を参照。

#### このAPIで発生するエラー

| ステータスコード | code | メッセージ | 説明 |
|---|---|---|---|
| 500 | INTERNAL_SERVER_ERROR | サーバーエラーが発生しました | 本番環境で `GATEKEEPER_BASE_URL` が未設定 |

## 処理フロー

本APIは `production` のみ有効なため、処理フローに `NODE_ENV` の分岐は持たない（環境による分岐はルーティング登録で行う）。

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインイン画面へのリダイレクト処理開始 | - | - | - | INFO | `サインイン画面へのリダイレクト処理開始` |
| `GATEKEEPER_BASE_URL` を確認する（未設定時） | 500 | `INTERNAL_SERVER_ERROR` | `サーバーエラーが発生しました` | ERROR | `GATEKEEPER_BASE_URL が未設定` |
| `GATEKEEPER_BASE_URL` を確認する（設定済み） | 302 | - | - | INFO | `リダイレクト完了` { destination } |

```mermaid
flowchart TD
    A[GET /api/v1/session/redirect] --> B([INFO: 処理開始])
    B --> E{GATEKEEPER_BASE_URL}
    E -->|未設定| EE([ERROR: 未設定])
    EE --> EER[500 INTERNAL_SERVER_ERROR]
    E -->|設定済み| F[Gatekeeperサインイン画面へリダイレクト]
    F --> FR([INFO: リダイレクト完了])
    FR --> FT[302]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class EER error
    class F action
    class E check
    class A,FT term
```

## 備考

- このアプリは Gatekeeper の URL を環境変数 `GATEKEEPER_BASE_URL` を通じて backend 側だけが知っており、フロントエンドには一切公開しない設計にしている（詳細は `docs/overview.md` を参照）
- 認証は不要なエンドポイント（`requireAuth()` を適用しない）
- **`production` 以外ではルーティングに登録しない。** ローカル開発では未認証時に自前の `/sign-in` 画面へフロントエンド側で遷移すればよく、このAPIを呼び出す必要がない
