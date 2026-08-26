# API 仕様書規約

## 概要

- 配置場所: `docs/api/{リソース}/` に API 単位で管理する（例: `docs/api/AUTH/`）
- API を追加・変更したら `docs/api/_api_list.md` と `docs/api/openapi/openapi.yaml` も更新する
- 新規 API 追加時は `docs/api/_template.md` をコピーして作成する

---

## ファイル命名・ID体系

| 要素 | 形式 | 例 |
|---|---|---|
| ファイル名 | `docs/api/{リソース}/API-{リソース}-{連番2桁}.md` | `docs/api/AUTH/API-AUTH-03.md` |
| API ID | `API-{リソース}-{連番2桁}` | `API-AUTH-03` |
| 派生API ID | `API-{リソース}-{連番2桁}-{枝番}` | `API-AUTH-01-1` |
| リソース区分 | `AUTH` / `SESSION` | - |

- ID は廃止しても再利用しない（永久欠番）
- 既存 API から派生する関連 API は、新規採番せず派生API ID（枝番）で対応する

---

## 必須セクション

各 API 仕様書に以下のセクションを必ず設ける。

| # | セクション | 内容 |
|---|---|---|
| 1 | 基本情報 | ID / メソッド / パス / 認証 / 権限 / 概要 |
| 2 | リクエスト | リクエストボディ（またはクエリ・パスパラメータ）のフィールド定義 |
| 3 | レスポンス | 成功時・エラー時のステータスコードと JSON 例 |
| 4 | 処理フロー | テーブル形式で記述（下記参照） |
| 5 | 使用するスキーマ | バリデーションに使う Zod スキーマのパスとシンボル名 |
| 6 | 備考 | 実装上の注意・特記事項 |

> 「使用するスキーマ」「備考」はない場合は省略してよい。

---

## 処理フロー

処理フローは **6 列テーブル** と **Mermaid フローチャート** をセットで記述する。

### テーブル形式

| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|

#### 各列の記載ルール

| 列 | エラーステップ | 中立・成功ステップ |
|---|---|---|
| ステータスコード | エラーコード（例: `400`） | `-` |
| エラーコード | コードを backtick で囲む（例: `` `BAD_REQUEST` ``） | `-` |
| エラーメッセージ | ユーザー向けメッセージ（例: `リクエストの形式が正しくありません`） | `-` |
| ログレベル | `WARN`（400・422、認証ミドルウェア由来の401・403）/ `ERROR`（業務ロジック由来の401・403・404・409・500） | `INFO`（開始・終了）/ `DEBUG`（中間成功） |
| ログ表示内容 | `メッセージ`（構造化フィールドは `{ userId, email }` のように併記する） | 開始・完了は必須、内部処理は `-` 可 |

#### ステップの標準構成

| ステップ | 位置 | 内容 |
|---|---|---|
| F01 | 先頭 | `{API名称}処理開始` のログ（INFO） |
| F02 | 認証後または先頭近く | リクエストボディを JSON としてパースする（400 BAD_REQUEST） |
| F03 | F02 の次 | バリデーションを実行する（422 VALIDATION_ERROR） |
| F0N | 末尾 | 成功レスポンスを返す（成功ステータスコード・INFO） |

> **認証処理のステップは処理フローに含めない**（→ [認証](#認証)）。認証必須 API でも JWT 検証・ロールチェックの行は記載せず、認証より後段の処理のみを記載する。ただし認証状態そのものが応答内容となる API（`GET /api/v1/session` 等）は例外。

> 分岐する処理（JSONパース・バリデーション・DB操作など）は **失敗時と成功時の両方の行を記載する**。

---

### フローチャート形式

テーブルの直後に Mermaid フローチャートを追加する。

#### ノード種別

| 種別 | 形状 | 用途 |
|---|---|---|
| 起点・終点 | `[text]`（緑） | エンドポイント・成功レスポンス |
| 処理 | `[text]`（青） | JSONパース・バリデーション・DB操作など |
| 判定 | `{text}`（黄） | 各ステップの成功/失敗チェック |
| エラーレスポンス | `[text]`（赤） | `[400 BAD_REQUEST]` など |
| LOG | `([text])`（色なし） | ログ出力（下記レベル参照） |

#### ログレベル

| レベル | 用途 |
|---|---|
| `INFO` | 処理開始（F01）・成功レスポンス（末尾ステップ） |
| `DEBUG` | 分岐ステップの成功時・中間処理の成功時 |
| `WARN` | BAD_REQUEST（400）・VALIDATION_ERROR（422）、および認証ミドルウェア（`requireAuth()` / `requireAdmin()`）由来の 401・403 |
| `ERROR` | 業務ロジック由来の UNAUTHORIZED（401）・FORBIDDEN（403）・NOT_FOUND（404）・CONFLICT（409）・INTERNAL_SERVER_ERROR（500） |

> 未認証・トークン切れのアクセスは日常的に発生するため、認証ミドルウェア由来の 401・403 は `WARN` とする（`docs/api/_auth.md` の処理フローと一致）。サインイン失敗のように業務ロジックで判定する 401 は `ERROR`。

#### 色定義（全フローチャートに追加）

```
classDef error fill:#e53935,stroke:#b71c1c,color:#fff
classDef action fill:#3949ab,stroke:#1a237e,color:#fff
classDef check fill:#f9a825,stroke:#e65100,color:#fff
classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff
```

#### 記載例（API-AUTH-03 サインイン）

```markdown
| 処理内容 | ステータスコード | エラーコード | エラーメッセージ | ログレベル | ログ表示内容 |
|---|---|---|---|---|---|
| サインイン処理開始 | - | - | - | INFO | `サインイン処理開始` |
| リクエストボディを JSON としてパースする（失敗時） | 400 | `BAD_REQUEST` | `リクエストの形式が正しくありません` | WARN | `JSONパース失敗` { message } |
| リクエストボディを JSON としてパースする（成功時） | - | - | - | DEBUG | `JSONパース成功` |
| `signinSchema` でバリデーションを実行する（失敗時） | 422 | `VALIDATION_ERROR` | （各バリデーションエラーメッセージ） | WARN | `バリデーション失敗` { message } |
| `signinSchema` でバリデーションを実行する（成功時） | - | - | - | DEBUG | `バリデーション成功` |
| email でユーザーを検索する（失敗時） | 401 | `UNAUTHORIZED` | `メールアドレスまたはパスワードが正しくありません` | ERROR | `ユーザーが見つからない` { email } |
| email でユーザーを検索する（成功時） | - | - | - | DEBUG | `ユーザー検索成功` { userId } |
| JWT 発行・DB 保存する（失敗時） | 500 | `INTERNAL_SERVER_ERROR` | `サーバーエラーが発生しました` | ERROR | `DB書き込み失敗` { message, stack } |
| JWT 発行・DB 保存する（成功時） | - | - | - | DEBUG | `JWT発行・DB保存完了` { userId } |
| 200 とトークンを返す | 200 | - | - | INFO | `サインイン完了` { userId } |

\`\`\`mermaid
flowchart TD
    A[POST /api/v1/auth/signin] --> B([INFO: 処理開始])
    B --> C[JSON パース]
    C --> CC{パース結果}
    CC -->|失敗| CE([WARN: パース失敗])
    CE --> CER[400 BAD_REQUEST]
    CC -->|成功| CD([DEBUG: パース成功])
    CD --> D[バリデーション]
    D --> DC{バリデーション結果}
    DC -->|失敗| DE([WARN: バリデーション失敗])
    DE --> DER[422 VALIDATION_ERROR]
    DC -->|成功| DD([DEBUG: バリデーション成功])
    DD --> E[ユーザー認証]
    E --> EC{認証結果}
    EC -->|失敗| EE([ERROR: 認証失敗])
    EE --> EER[401 UNAUTHORIZED]
    EC -->|成功| ED([DEBUG: 認証成功])
    ED --> F[JWT 発行・DB 保存]
    F --> FC{DB 書き込み結果}
    FC -->|失敗| FE([ERROR: DB失敗])
    FE --> FER[500 INTERNAL_SERVER_ERROR]
    FC -->|成功| FD([DEBUG: DB保存完了])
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
\`\`\`
```

> ログ表示内容の `{ … }` は構造化フィールドのキーを示す。メールアドレス等の連絡先は値をマスクして出力する（→ `docs/rules/common/comment-logging.md`「ログに出してはいけない情報」）。

---

## 認証

認証方式は環境によって異なる（処理フローの詳細: `docs/api/_auth.md`、全体像: `docs/overview.md`）。

| 環境 | 検証方式 | トークンの受け渡し |
|---|---|---|
| `production` | Gatekeeper Introspection API（サーバー間通信） | `access_token` Cookie |
| それ以外（development・test 等） | ローカル JWT 検証（`hono/jwt`） | `Authorization: Bearer <token>` ヘッダー |

仕様書には以下のルールで記載する。

- 「基本情報」の認証欄には `JWT 必須` とだけ記載する。検証方式・トークンの受け渡し方法は環境で異なるため各仕様書に書かない
- **「処理フロー」に個別の JWT 検証行を含めない。** 共通ミドルウェア（`requireAuth()`）の処理であり、`docs/api/_auth.md` の内容と重複・乖離するため。認証より後段（JSONパース・バリデーション・DB操作等）のみを記載する
  - **例外**: セッション情報取得（`GET /api/v1/session`）のように**認証状態そのものが応答内容となる API** は、認証の成否を処理フローに含めてよい。ただし検証方式の詳細（Introspection の各分岐等）までは書かず、「認証を検証する（失敗時 / 権限なし / 成功時）」の粒度に留め、詳細は `docs/api/_auth.md` を参照させる
- 管理者専用 API（マスターデータ更新系など）は「基本情報」の権限欄に `管理者` と記載する。ロールチェック（`requireAdmin()` による 403）も共通処理のため処理フローには含めない
- 認証・認可で返るステータスコードは共通で 401（未認証・トークン無効）/ 403（権限不足・このアプリの利用権限なし）/ 500（Gatekeeper 側の障害・サーバー設定エラー）。個別 API のレスポンス例には記載しなくてよい

### 環境によって有効・無効が変わる API

認証方式が環境で異なるため、一部の API は特定の環境でのみルーティングに登録される。該当する API は「基本情報」に `有効環境` 行を設け、登録されない環境では 404 になる旨を記載する。

| API | 有効環境 | 理由 |
|---|---|---|
| `/api/v1/auth/*`（API-AUTH-01〜07） | `production` 以外 | 本番の認証は Gatekeeper に委譲するため |
| `/api/v1/session`・`/api/v1/session/redirect`（API-SESSION-01〜02） | `production` のみ | ローカル開発では自前の認証機能で認証状態を判定でき、呼び出す必要がないため |

環境による有効・無効の分岐は `backend/src/index.ts` のルーティング登録で行い、ハンドラ内に `NODE_ENV` の分岐を持ち込まない。

---

## ユーザー参照

ユーザーデータの参照先は環境によって異なる（詳細: `docs/api/_user.md`・`docs/overview.md`）。

| 環境 | 参照先 | 取得方法 |
|---|---|---|
| `production` | Gatekeeper（ユーザー・権限を一元管理する別アプリ） | `requireAuth()` が呼ぶ Introspection API のレスポンス（`userId` / `email` / `roles`） |
| それ以外（development・test 等） | このアプリの `users` テーブル（DB-AUTH-01） | JWT ペイロードの `sub` をキーに自DBを参照する |

仕様書には以下のルールで記載する。

- 「処理フロー」に環境別のユーザー取得処理を書き分けない。認証済みユーザーは「認証コンテキストから取得した `userId`」として扱い、その取得経路の詳細は `docs/api/_auth.md`・`docs/api/_user.md` に委ねる
- 自DBの `users` テーブルへの JOIN を前提とした処理フロー（例: 一覧レスポンスに `users.email` を JOIN して含める）は記載しない。本番環境では `users` にレコードが存在せず成立しないため
- レスポンスにユーザー自身の `email` / `role` を含める場合、それが認証コンテキスト由来の値であることを「備考」に記載する
- リクエストで他ユーザーの情報を要求する仕様（ユーザー一覧・他ユーザーの表示名取得等）は現状このアプリでは実現できない（Introspection はトークンの持ち主の情報しか返さない）。必要になった場合は Gatekeeper 側へのユーザー取得API追加を含めて別途設計する
- 業務テーブルの `user_id` には外部キー制約を張らないため、「存在しないユーザーID」を 404 とする仕様が必要な場合は各 API の処理フローに明示する（DB 側の制約では担保されない → `docs/db/_user.md`）

---

## リクエストフィールドの記載

| フィールド名 | 型 | 必須 | 最小 | 最大 | バリデーション | 説明 |
|---|---|---|---|---|---|---|
| name | string | ✓ | 1文字 | 100文字 | - | 氏名 |
| phone | string \| null | - | 10文字 | 11文字 | 数字のみ | 電話番号（ハイフンなし） |

- 必須は `✓`、任意は `-`
- 任意フィールドの型は `string \| null` のように null 許容を明示する
- 最小・最大の記載ルール：
  - `string` 型 → 文字数で記載（例: `1文字`・`255文字`）
  - `integer` 型 → 数値で記載（例: `0`・`2,147,483,647`）
  - `decimal` 型 → 数値で記載（例: `0`・`9,999,999`）
  - 制限なし → `-` を記載

---

## エラーコード一覧

| HTTP | code | 用途 |
|---|---|---|
| 400 | `BAD_REQUEST` | JSON 壊れ・Content-Type 不正・空ボディ |
| 401 | `UNAUTHORIZED` | 認証エラー（トークンなし / 無効 / 期限切れ） |
| 403 | `FORBIDDEN` | 認可エラー（権限不足） |
| 404 | `NOT_FOUND` | リソースが存在しない / 論理削除済み |
| 409 | `CONFLICT` | 一意制約違反（メールアドレス重複など） |
| 422 | `VALIDATION_ERROR` | Zod バリデーション失敗 |
| 500 | `INTERNAL_SERVER_ERROR` | 予期せぬエラー |

---

## 更新ルール

- API を追加・変更したら以下を同時に更新する
  1. `docs/api/_api_list.md`（API一覧への追記）
  2. `docs/api/openapi/`（OpenAPI スキーマ。`openapi.yaml`・`paths/*.yaml`・`schemas/*.yaml`）
  3. 対応するテスト仕様書（`docs/tests/api/`）

### 検証とバンドル

OpenAPI を変更したらルートで検証する。

```bash
npm run openapi:lint     # OpenAPI として壊れていないかを検査する
npm run openapi:bundle   # 単一ファイルへマージした版を生成する
```

`openapi:lint` の有効ルールは `redocly.yaml` で定義する。構造・参照・型の不整合のみを検査し、`operationId`・`servers`・`securitySchemes` 等のスタイル系ルールは無効化している（無効化の理由は `redocly.yaml` のコメントを参照）。

`docs/api/openapi/openapi.bundle.yaml` は `openapi.yaml`・`paths/*.yaml`・`schemas/*.yaml` をマージした**生成物**で、**手で編集しない**。`.gitignore` に含めておりコミットしない。Swagger Editor 等の単一ファイルしか受け付けないツールに読ませる場合に生成する。
