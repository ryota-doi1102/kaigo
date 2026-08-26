# 認証処理（共通）

JWT 必須の全API共通で使われる認証ミドルウェア（`requireAuth()`、`backend/src/middleware/auth.ts`）の処理フローをまとめる。各APIの仕様書では認証処理の詳細を重複記載せず、このファイルを参照する。

## 環境ごとの検証方式

`NODE_ENV` により検証方式が分岐する（詳細: `docs/overview.md`）。

| 環境 | 方式 | トークンの受け渡し |
|---|---|---|
| `production` | Gatekeeper Introspection API（サーバー間通信） | `access_token` Cookie |
| それ以外（development・test 等） | ローカルJWT検証（`hono/jwt`） | `Authorization: Bearer <token>` ヘッダー |

## 各APIの仕様書での記載方法

各APIの「基本情報」テーブルには `認証 | JWT 必須` とだけ記載し、「処理フロー」テーブルに個別の JWT 検証行は含めない（このファイルの内容と重複・乖離するため）。認証処理より後段（JSONパース・バリデーション・DB操作等）のみを各APIの処理フローに記載する。

## 処理フロー（development等: ローカルJWT検証）

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| `JWT_SECRET` が未設定（サーバー設定エラー） | 500 | `INTERNAL_SERVER_ERROR` | `JWT_SECRET is not set` | ERROR | `JWT_SECRET が未設定` |
| `Authorization` ヘッダーを取得する（存在しない場合） | 401 | `UNAUTHORIZED` | `認証が必要です` | - | - |
| JWT を検証する（失敗時：署名不正・期限切れ等） | 401 | `UNAUTHORIZED` | `トークンが無効です` | WARN | `JWT 認証失敗`（`path`付き） |
| JWT を検証する（成功時） | - | - | - | - | - |

```mermaid
flowchart TD
    A[各APIへのリクエスト] --> B[Authorization ヘッダー取得]
    B --> BC{ヘッダー存在}
    BC -->|なし| BER[401 UNAUTHORIZED]
    BC -->|あり| C[JWT 検証]
    C --> CC{検証結果}
    CC -->|失敗| CE([WARN: JWT認証失敗])
    CE --> CER[401 UNAUTHORIZED]
    CC -->|成功| D[後続処理へ]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class BER,CER error
    class B,C action
    class BC,CC check
    class A,D term
```

## 処理フロー（production: Gatekeeper Introspection API）

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| `GATEKEEPER_BASE_URL`・`GATEKEEPER_CLIENT_APP_ID` が未設定（サーバー設定エラー） | 500 | `INTERNAL_SERVER_ERROR` | `Gatekeeper connection is not configured` | ERROR | `GATEKEEPER_BASE_URL または GATEKEEPER_CLIENT_APP_ID が未設定` |
| `access_token` Cookie を取得する（存在しない場合） | 401 | `UNAUTHORIZED` | `認証が必要です` | - | - |
| Gatekeeper Introspection API を呼び出す（送信前） | - | - | - | DEBUG | `Gatekeeper Introspection API を送信` { path } |
| Gatekeeper Introspection API を呼び出す（通信失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `Gatekeeper Introspection API 呼び出し失敗` { message, stack, ms } |
| Gatekeeper Introspection API を呼び出す（応答受信時） | - | - | - | DEBUG | `Gatekeeper Introspection API 応答` { status, ms } |
| Introspection のレスポンスを判定する（401） | 401 | `UNAUTHORIZED` | `トークンが無効です` | WARN | `Gatekeeper Introspection: トークン無効`（`path`付き） |
| Introspection のレスポンスを判定する（200以外かつ401以外：5xx・429等） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `Gatekeeper Introspection: 予期しないステータス`（`status`・`path`付き） |
| Introspection のレスポンスを判定する（200） | - | - | - | - | - |
| レスポンスをスキーマ検証する（失敗時：`roleType` 欠落等） | 500 | `INTERNAL_SERVER_ERROR` | `予期せぬエラーが発生しました` | ERROR | `Gatekeeper Introspection: レスポンス形式が不正`（`error`付き） |
| レスポンスをスキーマ検証する（成功時） | - | - | - | - | - |
| 自アプリ（`GATEKEEPER_CLIENT_APP_ID`）に対応するロールを抽出する（0件） | 403 | `FORBIDDEN` | `この操作を行う権限がありません` | WARN | `このアプリに対するロールが見つからない`（`userId`付き） |
| ロールを決定する（1件以上、複数存在する場合はADMINを優先） | - | - | - | - | - |

```mermaid
flowchart TD
    A[各APIへのリクエスト] --> B[access_token Cookie 取得]
    B --> BC{Cookie 存在}
    BC -->|なし| BER[401 UNAUTHORIZED]
    BC -->|あり| C[Gatekeeper Introspection API 呼び出し]
    C --> CC{呼び出し結果}
    CC -->|通信失敗| CE([ERROR: 呼び出し失敗])
    CE --> CER[500 INTERNAL_SERVER_ERROR]
    CC -->|401| DE([WARN: トークン無効])
    DE --> DER[401 UNAUTHORIZED]
    CC -->|200以外の非401| FE([ERROR: 予期しないステータス])
    FE --> FER[500 INTERNAL_SERVER_ERROR]
    CC -->|200| G[レスポンスをスキーマ検証]
    G --> GC{検証結果}
    GC -->|失敗| GE([ERROR: レスポンス形式が不正])
    GE --> GER[500 INTERNAL_SERVER_ERROR]
    GC -->|成功| H[自アプリのロールを抽出]
    H --> HC{ロール件数}
    HC -->|0件| HE([WARN: ロールが見つからない])
    HE --> HER[403 FORBIDDEN]
    HC -->|1件以上| I[ADMINを優先してロールを決定し、後続処理へ]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class BER,CER,DER,FER,GER,HER error
    class B,C,G,H action
    class BC,CC,GC,HC check
    class A,I term
```

## 処理フロー（ADMIN限定API: ロールチェック）

管理者専用API（マスターデータ更新系など）は `requireAuth()` の後段に `requireAdmin()` を適用する。`requireAuth()` 自体は上記2つの処理フローと共通。

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| ロール（ADMIN）を確認する（失敗時） | 403 | `FORBIDDEN` | `この操作を行う権限がありません` | - | - |
| ロール（ADMIN）を確認する（成功時） | - | - | - | - | - |

```mermaid
flowchart TD
    A[requireAuth 通過後] --> B[ロール確認]
    B --> BC{role が ADMIN}
    BC -->|いいえ| BER[403 FORBIDDEN]
    BC -->|はい| C[後続処理へ]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class BER error
    class B action
    class BC check
    class A,C term
```

## 備考

- `requireAdmin()`（`backend/src/middleware/auth.ts`）はログ出力を行わない
- 「`Authorization` ヘッダーを取得する」「`access_token` Cookie を取得する」の401、`requireAdmin()` の403、および各種「成功時」の行はログ出力を行っていない（`/spec:api` 規約上はログ必須の分岐点だが、現状は未実装。既知の差分として記録する）
- 「JWT を検証する（失敗時）」「Introspection: トークン無効」「ロールが見つからない」の `WARN` は規約どおり（`/spec:api` のログレベル規定で、認証ミドルウェア由来の 401・403 は `WARN` と定めている）
