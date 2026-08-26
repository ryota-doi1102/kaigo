# API 実装規約

## 概要

- ルーティング: `backend/src/routes/` にリソース単位で管理する
- ビジネスロジック: `backend/src/services/{resource}/` に API 単位で管理する
- バリデーションスキーマ: `shared/schemas/` を優先し、backend 固有の拡張は `backend/src/schemas/` に置く

---

## ディレクトリ構成

```
backend/src/
├── routes/
│   └── users.ts               # PUT/GET/DELETE /api/v1/users など
├── services/
│   └── authService/
│       ├── index.ts            # サービスオブジェクトをまとめてエクスポート
│       ├── common.ts           # 複数の API で共有する型・関数
│       ├── API-AUTH-02.ts      # signup
│       ├── API-AUTH-03.ts      # signin
│       └── ...
├── repositories/
│   └── userRepository.ts       # テーブル単位の DB アクセス（service はここ経由で db を呼ぶ）
├── schemas/
│   └── user.ts                 # backend 固有のスキーマ拡張（base64画像など）
├── middleware/
│   ├── auth.ts                 # JWT 認証ミドルウェア
│   └── error.ts                # AppError クラス・errorHandler
└── types/
    └── api.ts                  # ErrorCode / ErrorResponse / SuccessResponse
```

API 実装に関わる範囲のみ抜粋（`lib/`・`db/`・`tests/` を含む全体は `docs/rules/common/backend.md` を参照）。

---

## ルート実装（routes/）

### 基本構造

`OpenAPIHono` + `createRoute` を使う。`defaultHook` でバリデーションエラー（422）を共通処理する。

```ts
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
            );
        }
    },
});
```

### 認証ミドルウェアの適用

- 認証が必要なルートには `requireAuth()` を適用する
- `use("/:id", requireAuth())` のように、パターンでまとめて適用できる
- 認証不要ルートには適用しない（例: サインアップ・サインイン系の `/api/v1/auth/*`）
- 管理者専用ルート（マスターデータ更新系など）は `requireAuth()` の**後段**に `requireAdmin()` を適用する（権限不足は 403 `この操作を行う権限がありません`）

検証方式は環境によって異なり、`src/middleware/auth.ts` の内部で分岐する（詳細: `docs/api/_auth.md`）。

| 環境 | 検証方式 | トークンの受け渡し |
|---|---|---|
| `production` | Gatekeeper Introspection API（サーバー間通信） | `access_token` Cookie |
| それ以外（development・test 等） | ローカル JWT 検証（`hono/jwt`） | `Authorization: Bearer <token>` ヘッダー |

- **環境による検証方式の分岐は `middleware/auth.ts` に閉じ込める。** ルート・サービスに `NODE_ENV` の分岐やトークン取得処理を書かない
- ルート・サービスは検証済みの認証コンテキスト（`userId` / `email` / `role`）だけを参照する
- 認証エラーのメッセージは共通で以下を使う

| 状況 | ステータス | メッセージ |
|---|---|---|
| Authorization ヘッダー／`access_token` Cookie がない | 401 | `認証が必要です` |
| トークンが無効・期限切れ | 401 | `トークンが無効です` |
| ロール不足・このアプリの利用権限なし | 403 | `この操作を行う権限がありません` |
| Gatekeeper 側の障害（Introspection の通信失敗・5xx 等） | 500 | `予期せぬエラーが発生しました` |
| サーバー設定エラー（環境変数の未設定） | 500 | `JWT_SECRET is not set` / `Gatekeeper connection is not configured` |

```ts
// ルート全体に適用する（実例: sessionRoute）
sessionRoute.use("/", requireAuth());

// パスパターンでまとめて適用する
usersRoute.use("/:id", requireAuth());
```

### 認証済みユーザーの取得（ユーザー参照）

ユーザーデータの参照先は環境によって異なる（`production` は Gatekeeper の Introspection API、それ以外はこのアプリの `users` テーブル。詳細: `docs/api/_user.md`・`docs/overview.md`）。実装では以下に従う。

- 認証済みユーザーの識別子は必ず `requireAuth()` がセットした認証コンテキストから取得する。リクエストボディ・クエリパラメータで受け取った `userId` を信用しない
- ユーザー自身の `email` / `role` も認証コンテキストの値を使う。`users` テーブルを引き直さない（本番環境ではレコードが存在しない）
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

### Content-Type・ボディ検証ミドルウェア

JSON を受け取る PUT/POST ルートには、Zod バリデーションの前に Content-Type と空ボディのチェックを行う。

```ts
usersRoute.use("/:id", async (c, next) => {
    if (c.req.method === "PUT") {
        const contentType = c.req.header("content-type");
        const badRequest = c.json(
            {
                status_code: 400,
                is_success: false as const,
                error: { code: "BAD_REQUEST", messages: ["リクエストの形式が正しくありません"] },
            },
            400,
        );
        if (!contentType?.includes("application/json")) return badRequest;
        try {
            const text = await c.req.raw.clone().text();
            if (!text.trim()) return badRequest;
            JSON.parse(text);
        } catch {
            return badRequest;
        }
    }
    return next();
});
```

### パスパラメータのスキーマ

- `z.string().uuid()` を使うと、非 UUID 文字列が Zod レベルで弾かれてサービスに到達しない
- サービス側で 404 を返すテストが必要な場合は `z.string()` を使い、サービス内で NOT_FOUND を throw する

```ts
// 404 をサービス側で制御する場合
params: z.object({ id: z.string() }),

// Zod レベルで UUID を強制する場合（サービスまで到達させない）
params: z.object({ id: z.string().uuid() }),
```

### レスポンス形式

| 状況 | ステータス | 形式 |
|---|---|---|
| 成功（データあり） | 200 | `{ status_code: 200, is_success: true, data: T }` |
| 成功（データなし） | 204 | `c.body(null, 204)` |
| バリデーションエラー | 422 | `{ status_code: 422, is_success: false, error: { code, messages } }` |
| 認証エラー | 401 | `{ status_code: 401, is_success: false, error: { code, messages } }` |
| リソース未検出 | 404 | AppError → errorHandler が変換 |
| 重複エラー | 409 | AppError → errorHandler が変換 |
| サーバーエラー | 500 | AppError / Error → errorHandler が変換 |

> `is_success` を使う（`success` ではない）

---

## サービス実装（services/{resource}/）

### ファイル分割

- API 1 本につき 1 ファイルに対応させる（`API-AUTH-03.ts` = `signin`）
- 複数 API で使う共通関数・型は `common.ts` に集約する
- `index.ts` でサービスオブジェクトにまとめてエクスポートする

```ts
// index.ts
import { signup } from "./API-AUTH-02.js";
import { signin } from "./API-AUTH-03.js";

export const authService = {
    signup,
    signin,
};
```

### 関数シグネチャ

- 引数の型は `backend/src/schemas/` の `BackendInput` 型を使う
- 戻り値の型は `common.ts` に定義した型を使う

```ts
export const updateUserProfile = async (
    userId: string,
    data: UserProfileEditBackendInput,
): Promise<UserProfileDetail> => { ... }
```

### 実装順序

1. **存在チェック** — 対象リソースが存在するか確認し、存在しない場合は 404 を throw する
2. **重複チェック** — メールアドレスなど一意制約のある項目を確認し、重複があれば 409 を throw する
3. **副作用の準備** — ファイル保存など副作用を伴う処理をトランザクション前に実行する
4. **DB トランザクション** — 複数テーブルへの書き込みはサービス層で `db.transaction()` を開始し、`tx` を `Executor` 型（`repositories/types.ts`）としてリポジトリの最終引数に渡す（→ `/common:backend`）。サービスから `tx.insert()` 等を直接呼ばない
5. **後処理** — 古い画像の削除など、トランザクション成功後に実行する副作用を行う
6. **取得して返す** — 更新後のデータを再取得して返す（または `void`）

```ts
// 存在チェック（論理削除の除外はリポジトリ側の WHERE で担保する）
const existingUser = await userRepository.findById(userId);
if (!existingUser) throw new AppError(404, "NOT_FOUND", "ユーザーが見つかりません");

// 重複チェック（自分自身の除外はサービス層で判定する）
const emailConflict = await userRepository.findByEmail(email);
if (emailConflict && emailConflict.id !== userId) {
    throw new AppError(409, "CONFLICT", "メールアドレスが既に登録されています");
}
```

### null / undefined 判定（更新時）

更新時、リクエストで `undefined` のフィールドは更新対象から除外し（変更なし）、`null` が送られたフィールドのみ DB の対応カラムを NULL に更新する（値の削除）。

```ts
// ✓ 正しい（undefined は更新対象から除外し、null のみ NULL に変換）
...(phone !== undefined && { phone }),

// ✗ 誤り（undefined も null に変換してしまい、"変更なし" のつもりが値を消してしまう）
phone: phone || null,
```

### 配列フィールドの更新（delete-then-insert）

更新時は既存データを全削除してから再挿入する。

```ts
await db.transaction(async (tx) => {
    await userWorkTypeRepository.deleteByUserId(userId, tx);
    if (workTypeNames && workTypeNames.length > 0) {
        await userWorkTypeRepository.createMany(
            workTypeNames.map((wt, i) => ({ userId, workType: wt, sortOrder: i })),
            tx,
        );
    }
});
```

### エラーハンドリング

- 想定済みエラーは `AppError` を throw する（errorHandler が適切なレスポンスに変換する）
- トランザクション内でのエラーは `AppError` でラップして throw する
- 予期せぬエラー（plain `Error`）はキャッチせず、errorHandler に委ねる

```ts
throw new AppError(404, "NOT_FOUND", "ユーザーが見つかりません");
throw new AppError(409, "CONFLICT", "メールアドレスが既に登録されています");
throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
```

### ロギング

- `getAppLogger(["services", "resource", "API-XXX-YY"])` でロガーを生成する
- `info`: 処理開始・正常完了
- `debug`: 中間処理の成功
- `warn`: 400・422、および認証ミドルウェア（`requireAuth()` / `requireAdmin()`）由来の 401・403
- `error`: 業務ロジック由来の 401・403・404・409・500（エラーレスポンスを返す直前）

詳細は `docs/rules/spec/api.md` の「ログレベル」を参照。

```ts
const logger = getAppLogger(["services", "auth", "API-AUTH-03"]);

logger.error("投稿が見つからない", { postId });
logger.info("サインイン成功", { userId });
```

---

## スキーマ構成

### shared/schemas/ と backend/src/schemas/ の使い分け

| 場所 | 用途 |
|---|---|
| `shared/schemas/user.ts` | フロントエンドと共有するバリデーションルール |
| `backend/src/schemas/user.ts` | backend 固有の拡張（base64 画像・nullable 化など） |

ルートで使用するスキーマは必ず `backend/src/schemas/` のものを import する。`shared/schemas/` を直接 import しない。

```ts
// ✓ backend スキーマを import する
import { userProfileEditBackendSchema } from "../schemas/user.js";

// ✗ shared スキーマを直接 import しない
import { userProfileEditSchema } from "@shared/schemas/user.js";
```

### undefined と null の使い分け（作成時・更新時）

任意フィールドの扱いは、作成 API と更新 API で異なる。

| 操作 | 任意フィールドのスキーマ | 省略時（undefined） | null 時 |
|---|---|---|---|
| 作成 | `.optional()` | 許可（未設定のまま作成） | 不許可（422 VALIDATION_ERROR） |
| 更新 | `.optional().nullable()` | 許可（変更なし） | 許可（NULL に更新＝値を削除） |

```ts
// ✓ 作成時の任意フィールド（省略可・null不可）
phone: z.string().optional(),

// ✗ 作成時に nullable を付けない
phone: z.string().optional().nullable(),

// ✓ 更新時の任意フィールド（省略可・null可）
phone: z.string().optional().nullable(),
```

### 更新スキーマは作成スキーマを派生させる

更新スキーマは作成スキーマを `omit` + `extend` で導出する。フィールドを重複定義しない。

```ts
// shared/schemas/user.ts
export const userProfileEditSchema = userProfileCreateSchema
    .omit({ password: true, agreedToTerms: true })  // 更新不要な項目を除外
    .extend({
        phone: z.string().optional().nullable(),       // optional → optional+nullable に昇格
        postalCode: z.string().optional().nullable(),
        prefecture: z.string().optional().nullable(),
        // ...
    });

// backend/src/schemas/user.ts
export const userProfileEditBackendSchema = userProfileEditSchema
    .omit({ profileImage: true })               // backend で差し替える項目を除外
    .extend({
        profileImage: profileImageBase64Schema,  // base64 文字列に変更
    });

export type UserProfileEditBackendInput = z.infer<typeof userProfileEditBackendSchema>;
```

作成 API の backend スキーマは、作成スキーマの `.optional()` フィールドをそのまま引き継ぐ（編集スキーマの `nullable` なフィールドは再利用しない）。

```ts
// backend/src/schemas/user.ts
export const userProfileCreateBackendSchema = userProfileCreateSchema
    .omit({ profileImage: true })
    .extend({
        profileImage: profileImageBase64Schema,
    });
```

---

## エラーコード一覧

→ `docs/rules/spec/api.md` のエラーコード一覧を参照。

> 認証・認可エラーのメッセージは「認証ミドルウェアの適用」の表を参照。
