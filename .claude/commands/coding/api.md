# backend API コーディング規約

backend の API 実装時に参照するコーディング規約。

詳細は `docs/rules/coding/api.md` を参照。

---

## TypeScript 共通ルール

詳細は `/common:typescript` を参照。

---

## Hono ルーティング

- ルートは `src/routes/` 配下にリソース単位でファイルを分割する
- URL は `/api/v1/` プレフィックスで統一する
- ファイル名はリソース名（`auth.ts`・`session.ts`）、ルート変数名は `{リソース}Route`（`authRoute`・`sessionRoute`）
- 1ファイルに対して1リソースを原則とする

**ファイル構成順序：**

1. import
2. 型定義
3. ルート定義
4. export

```ts
import { createRoute, OpenAPIHono } from "@hono/zod-openapi"
import { userProfileCreateBackendSchema } from "../schemas/user.js"
import { userService } from "../services/userService/index.js"

const usersRoute = new OpenAPIHono({
    defaultHook: (result, c) => {
        if (!result.success) {
            return c.json(
                {
                    status_code: 422,
                    is_success: false as const,
                    error: {
                        code: "VALIDATION_ERROR",
                        messages: result.error.issues.map((i) => i.message),
                    },
                },
                422,
            )
        }
    },
})

export { usersRoute }
```

---

## レスポンス形式

- 成功時: `{ status_code: number, is_success: true, data: T }`
- 失敗時: `{ status_code: number, is_success: false, error: { code: ErrorCode, messages: string[] } }`
- `status_code` は HTTP ヘッダーのステータスコードと必ず同じ値にする
- エラーは共通ミドルウェア（`src/middleware/error.ts`）で処理する
- 本番環境ではスタックトレースを含めない

> `is_success` を使う（`success` ではない）。エラーメッセージは `messages: string[]`（配列）。

**型の使い分け：**

| 用途 | 使用する型 |
|---|---|
| ルートのレスポンス型注釈 | `backend/src/types/api.ts` の `SuccessResponse<T>` / `ErrorResponse` |
| shared との契約（フロントと共有） | `shared/types/api.ts` の `ApiResponse<T>` |

**使用可能なエラーコード（`ErrorCode`）**: `/spec:api` のエラーコード一覧を参照（規約本体は `docs/rules/spec/api.md`）。

**エラーメッセージのルール：**

- エラーレスポンスの `messages` はユーザーに表示することを想定した日本語のメッセージであること
- `messages` は必ず `docs/api/_status_codes.md` のエラーメッセージ一覧から使用する
- 一覧にないメッセージを使用する必要がある場合は、実装前にユーザーに確認を取り、承認を得てから `_status_codes.md` に追記する
- 英語メッセージ（`"Validation error"`, `"Not found"` 等）は使用禁止
- API 仕様書（`docs/api/{リソース}/API-XXX-YY.md`）に記載されていないメッセージをレスポンスで返してはならない

---

## バリデーション

- リクエストのバリデーションは `@hono/zod-openapi` の `zValidator` を使う
- ルートで使用するスキーマは `backend/src/schemas/` のものを import する（`shared/schemas/` を直接 import しない）
- バリデーションエラー（値の不正）は **422 `VALIDATION_ERROR`** を返す
- リクエスト形式不正（JSON が壊れている等）は **400 `BAD_REQUEST`** を返す

---

## スキーマ設計ルール

### undefined と null の使い分け（作成時・更新時）

任意フィールドの `undefined`（省略）・`null`（明示的な空値）の扱いは、作成 API と更新 API で異なる。

- 必須フィールド: `.optional()` を付けない（省略 → 422）
- 作成 API の任意フィールド: `.optional()` のみ付ける（`.nullable()` は付けない）。省略（undefined）は許可、`null` は不許可（422）
- 更新 API の任意フィールド: `.optional().nullable()` を付ける。省略（undefined）は「変更なし」、`null` は「値を削除（NULL に更新）」

```ts
// ✓ 作成時の任意フィールド（省略可・null不可）
phone: z.string().optional(),

// ✗ 作成時に nullable を付けない
phone: z.string().optional().nullable(),

// ✓ 更新時の任意フィールド（省略可・null可）
phone: z.string().optional().nullable(),
```

### undefined（変更なし）と null（値削除）の判定

更新 API のサービス層では、リクエストで `undefined` のフィールドは更新対象から除外し、`null` が送られたフィールドのみ DB の対応カラムを NULL に更新する。

```ts
// ✓ 正しい（undefined は更新対象から除外し、null のみ NULL に変換）
...(phone !== undefined && { phone }),

// ✗ 誤り（undefined も null に変換してしまい、"変更なし" のつもりが値を消してしまう）
phone: phone || null,
```

### スキーマは backend のものを参照する

ルートで使用するスキーマは `backend/src/schemas/` に定義した backend スキーマを import する。`shared/schemas/` を直接 import しない。

```ts
// ✓ backend スキーマを import する
import { userProfileEditBackendSchema } from "../schemas/user.js";

// ✗ shared スキーマを直接 import しない
import { userProfileEditSchema } from "@shared/schemas/user.js";
```

### 更新 API のスキーマは作成 API のスキーマを派生させる

更新スキーマは作成スキーマを基にして `omit` + `extend` で定義する。フィールドを重複定義しない。

```ts
// shared/schemas/user.ts
export const userProfileEditSchema = userProfileCreateSchema
    .omit({ password: true, agreedToTerms: true })
    .extend({
        phone: z.string().optional().nullable(),
        postalCode: z.string().optional().nullable(),
    });

// backend/src/schemas/user.ts
export const userProfileEditBackendSchema = userProfileEditSchema
    .omit({ profileImage: true })
    .extend({
        profileImage: profileImageBase64Schema,
    });
```

---

## 認証・認可

- 認証が必要なルートは必ず `requireAuth()` ミドルウェアを適用する
- JWT の検証は `src/middleware/auth.ts` で行う
- 認証エラーは 401、認可エラーは 403 を返す
- 認証不要ルートには適用しない（例: サインアップ・サインイン系の `/api/v1/auth/*`）
- 管理者専用ルート（マスターデータ更新系など）は `requireAuth()` の**後段**に `requireAdmin()` を適用する

検証方式は環境によって異なり、`src/middleware/auth.ts` の内部で分岐する（詳細: `docs/api/_auth.md`）。

| 環境 | 検証方式 | トークンの受け渡し |
|---|---|---|
| `production` | Gatekeeper Introspection API（サーバー間通信） | `access_token` Cookie |
| それ以外（development・test 等） | ローカル JWT 検証（`hono/jwt`） | `Authorization: Bearer <token>` ヘッダー |

- **環境による検証方式の分岐は `middleware/auth.ts` に閉じ込める。** ルート・サービスに `NODE_ENV` の分岐やトークン取得処理を書かない
- ルート・サービスは検証済みの認証コンテキスト（`userId` / `email` / `role`）だけを参照する

| 状況 | ステータス | メッセージ |
|---|---|---|
| Authorization ヘッダー／`access_token` Cookie がない | 401 | `認証が必要です` |
| トークンが無効・期限切れ | 401 | `トークンが無効です` |
| ロール不足・このアプリの利用権限なし | 403 | `この操作を行う権限がありません` |
| Gatekeeper 側の障害（Introspection の通信失敗・5xx 等） | 500 | `予期せぬエラーが発生しました` |
| サーバー設定エラー（環境変数の未設定） | 500 | `JWT_SECRET is not set` / `Gatekeeper connection is not configured` |

### ユーザー参照

ユーザーデータの参照先は環境によって異なる（`production` は Gatekeeper の Introspection API、それ以外はこのアプリの `users` テーブル。詳細: `docs/api/_user.md`）。

- 認証済みユーザーの識別子は必ず `requireAuth()` がセットした認証コンテキストから取得する。リクエストボディ・クエリパラメータで受け取った `userId` を信用しない
- ユーザー自身の `email` / `role` も認証コンテキストの値を使い、`users` テーブルを引き直さない（本番環境ではレコードが存在しない）
- 環境分岐（`NODE_ENV` による `if`）をルート・サービスに書かない。分岐は認証ミドルウェア側に閉じ込める
- 業務テーブルの `user_id` は認証コンテキストの `userId` をそのまま保存する（ローカルは `users.id`、本番は Gatekeeper が採番した値が入る）

```ts
// ✓ 認証コンテキストから取得する（requireAuth() が c.set("authUser", ...) でセットする）
const { userId } = c.get("authUser");
const posts = await postService.list(userId);

// ✗ リクエストで渡された userId を信用する（なりすましを許す）
const { userId } = await c.req.json();

// ✗ users テーブルからユーザー情報を引き直す（本番では 0 件になる）
const [user] = await db.select().from(users).where(eq(users.id, userId));
```

---

## ディレクトリ構成

```
backend/src/
├── routes/        # ルーティング（リソース単位）
├── services/      # ビジネスロジック（API 単位でファイル分割）
├── repositories/  # DB アクセス（テーブル単位でファイル分割）
├── middleware/    # 共通ミドルウェア
├── schemas/       # backend 固有のスキーマ拡張
├── db/            # DB接続・スキーマ定義
└── types/         # backend 固有の型定義
```

API 実装に関わる範囲のみ抜粋（`lib/`・`tests/` を含む全体は `/common:backend` を参照）。

- `routes/` にはルーティングのみ記述する
- ビジネスロジックは `services/` に切り出す
- `routes/` から直接 `db`・`repositories/` を呼ばない（必ず `services/` 経由）
- `services/` から `db` を直接呼ばない（必ず `repositories/` 経由。例外はトランザクションの開始のみ）
- トランザクションはサービス層で `db.transaction()` を開始し、`tx` を `Executor` 型（`repositories/types.ts`）としてリポジトリの最終引数に渡す（`tx.insert()` 等をサービスから直接呼ばない）
- サービスは API 単位でファイルを分割し、`index.ts` でまとめてエクスポートする

---

## コメント・ロギング

共通規約は `/common:comment-logging` を参照。

---

## API 実装フロー

API を実装・変更する際は以下の手順を順番に実行すること。

### 1. API 仕様書を読む

- 仕様書は `docs/api/` 配下の Markdown ファイルで管理する
- 実装前に対象の仕様書を必ず読み込み、リクエスト・レスポンス・エラー仕様を把握する
- エラーレスポンスの `messages` は仕様書の処理フロー表に記載のメッセージを使用する
- 仕様書に記載のないメッセージが必要な場合は、実装前にユーザーに確認し、`docs/api/_status_codes.md` に追記してから使用する

### 2. API を実装する

- `src/routes/` にルートを実装する（`OpenAPIHono` + `createRoute` を使う）
- ビジネスロジックは `src/services/` に切り出す
- バリデーションは `@hono/zod-openapi` + `backend/src/schemas/` を使う

### 3. API 一覧（_api_list.md）を更新する

- `docs/api/_api_list.md` に追加・変更した API を記載する

---

## 実装パターン詳細

ルート・サービス・スキーマの具体的な実装パターンは `docs/rules/coding/api.md` を参照。

主要ルール（抜粋）：

- `is_success` フィールドを使う（`success` ではない）、エラーは `messages: string[]`
- パスパラメータで 404 をサービス側で制御する場合は `z.string()`、Zod で弾く場合は `z.string().uuid()`
- 更新時、任意フィールドが `undefined` なら更新対象から除外し、`null` ならそのまま NULL 更新に使う
- サービスは API 単位でファイルを分割し、`index.ts` でまとめてエクスポートする
- トランザクション内の予期せぬエラーは `AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました")` で throw する
- 作成時の任意フィールドは `.optional()` のみ、更新時は `.optional().nullable()` を付ける
- ルートで参照するスキーマは `backend/src/schemas/` のものを使う（`shared/schemas/` を直接 import しない）
- 更新スキーマは作成スキーマを `omit` + `extend` して派生させる（重複定義しない）
