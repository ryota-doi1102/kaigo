# API テスト規約

API まわりのテストを作成・変更する際に参照する規約。**ルート層とサービス層の2層**を扱う。

- 仕様書: `docs/tests/api/{層}/{リソース}/API-XXX-YY.md`
- テストコード: `backend/src/tests/api/{層}/`
- 仕様書規約: `docs/rules/test-spec/api.md`
- 共通ルール: `docs/rules/common/test.md`

**ID は API 仕様書（`docs/api/`）の API ID を流用する。** 同じ ID で両層の仕様書・テストを引ける。

## 層の一覧

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| ルート | `backend/src/routes/` | service をモック | `docs/tests/api/route/` | `backend/src/tests/api/route/` |
| サービス | `backend/src/services/` | repository をモック | `docs/tests/api/service/` | `backend/src/tests/api/service/` |

ルート層は HTTP 契約（ステータス・ボディ形状）を、サービス層はビジネスロジック（分岐・例外・副作用）を担保する。**ルート層はサービスを全面モックするため、サービスの中身を検証できるのはサービス層だけ**である。

### ルート層で service をモックしない例外

**service が I/O を持たない写像関数の場合は、service をモックせず実物を通す。** モックすると「入力から何が導出されるか」を検証する TC が、モックの戻り値を確認するだけの空洞になるため。該当するのは以下の2パターン。

| パターン | 該当 API | モックする対象 | 理由 |
|---|---|---|---|
| 認証ミドルウェアの検証が主目的 | `API-SESSION-01` | `fetch`（Gatekeeper Introspection） | 認証コンテキストから何が導出されるかを検証するため、認証の全経路を通す必要がある |
| service が環境変数等から値を組み立てるだけ | `API-SESSION-02` | なし（`vi.stubEnv` で外部入力を与える） | リダイレクト先 URL の組み立てが検証対象そのもののため |

I/O（DB アクセス・外部 API 呼び出し）を持つ service は、この例外に該当しない。通常どおり service をモックする。

---

## ルート層

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| HTTP ステータスコード・エラーコード・レスポンスの形状 | ビジネスロジックの分岐（→ サービステスト） |
| 認証の通過可否（401・403 の返り方） | repository の呼び出し引数・回数（→ サービステスト） |
| リクエスト（クエリ・パラム・ボディ）のバリデーション結果 | 実際に DB へ保存されること（→ リポジトリテスト） |

サービスを全面モックするため、**サービスの中身はこの層では検証できない**（→ サービス層）。

---

### TC 番号体系

→ `docs/rules/common/test.md` の「api / ルート層」を参照。

#### 各セクションの標準 TC

#### 認証系（JWT 必須 API）

**検証方式は環境で変わる**（詳細: `docs/api/_auth.md`）。対象 API の「有効環境」に応じて使い分ける。

| 環境 | 検証方式 | トークンの受け渡し |
|---|---|---|
| `production` | Gatekeeper Introspection API | `access_token` Cookie |
| それ以外 | ローカル JWT 検証（`hono/jwt`） | `Authorization: Bearer` ヘッダー |

**ローカル JWT 検証（`production` 以外で有効な API）**

| TC | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `Authorization` ヘッダーなしでリクエストを送信する | 401 / UNAUTHORIZED / 認証が必要です |
| TC-002 | 不正な形式のトークン（`Bearer invalid_token`）を付与する | 401 / UNAUTHORIZED / トークンが無効です |
| TC-003 | 期限切れのトークンを付与する | 401 / UNAUTHORIZED / トークンが無効です |

**Gatekeeper Introspection（`production` で有効な API）**

| TC | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `access_token` Cookie なしでリクエストを送信する | 401 / UNAUTHORIZED / 認証が必要です |
| TC-002 | Introspection が 401 を返す（無効・期限切れトークン） | 401 / UNAUTHORIZED / トークンが無効です |
| TC-003 | `access_token` Cookie を付与せず `Authorization` ヘッダーのみを付与する | 401 / UNAUTHORIZED / 認証が必要です |
| TC-004 | Introspection の `roles[]` に自アプリのロールが含まれない | 403 / FORBIDDEN / この操作を行う権限がありません |

> Introspection の通信失敗・非200応答・スキーマ検証失敗は**エラー（500〜599）**に置く（`API-SESSION-01` の `TC-501`〜`TC-505` が該当）。認証系（001〜099）には 401・403 のみを置く。なお `TC-506` は本番環境でスタックトレースを返さないことの確認で、標準 TC-503 に相当する。

両環境で有効な API は、テスト実行環境（`NODE_ENV=test`）がローカル JWT 検証を通るため**ローカル JWT 検証の表**を使う。

#### 必須フィールドの標準パターン

| TC | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-3XX | `{field}` を省略する | 422 / VALIDATION_ERROR / {field}は必須項目です |
| TC-3XX | `{field}` に `null` を指定する | 422 / VALIDATION_ERROR（型エラーのためメッセージ検証は任意） |
| TC-3XX | `{field}` に空文字 `""` を指定する | 422 / VALIDATION_ERROR / {field}は必須項目です |
| TC-3XX | `{field}` に形式違反の値を指定する | 422 / VALIDATION_ERROR / {field}は{format}形式で入力してください |

#### 任意フィールドの標準パターン（作成 API）

| TC | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-3XX | `{field}` を省略する | 204（undefined は null に変換されて DB に保存される） |
| TC-3XX | `{field}` に `null` を指定する | 204（null で{field}をクリアする） |
| TC-3XX | `{field}` に空文字 `""` を指定する | 204（空文字は null に変換されて DB に保存される） |

> 更新 API では `undefined` は「変更なし」（既存値を保持）となるため、省略時の期待値は「値が変わらないこと」になる（→ `docs/rules/coding/api.md` の「null / undefined 判定（更新時）」）。

#### エラー（500系）標準 TC

| TC | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | DB 接続失敗時にリクエストを送信する | 500 / INTERNAL_SERVER_ERROR（メッセージは実行環境依存のため検証しない） |
| TC-502 | トランザクション内で DB エラーが発生した場合にリクエストを送信する | 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |
| TC-503 | `NODE_ENV=production` 時に 500 エラーが発生した場合、スタックトレースがレスポンスに含まれないことを確認する | 500 / INTERNAL_SERVER_ERROR / `stack` キーが存在しない |

> TC-501 は DB 接続失敗などの生の `Error` が伝播するため、実際のメッセージは環境依存となる。メッセージのアサートは行わない。  
> TC-502 は service 層でラップした `AppError` を想定するため、メッセージをアサートする。

---

### テスト実装（backend/src/tests/api/route/API-XXX-YY.test.ts）

#### ファイル命名・配置

```
backend/src/tests/api/route/API-AUTH-02.test.ts
backend/src/tests/api/route/API-AUTH-03.test.ts
```

#### セットアップテンプレート

```ts
import { OpenAPIHono } from "@hono/zod-openapi";
import { sign } from "hono/jwt";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError, errorHandler } from "../../middleware/error.js";
import usersRoute from "../../routes/users.js";
import { userService } from "../../services/userService/index.js";
import type { ErrorResponse } from "../../types/api.js";

vi.mock("../../lib/logger.js", () => ({
    getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
    initLogger: vi.fn(),
}));

vi.mock("../../services/userService/index.js", () => ({
    userService: {
        updateUserProfile: vi.fn(),
        // 使うメソッドをすべて列挙する
    },
}));

const app = new OpenAPIHono();
app.route("/api/v1/users", usersRoute);
app.onError(errorHandler);

const JWT_SECRET = "test-secret";
const VALID_USER_ID = "11111111-1111-1111-1111-111111111111";

/** 必須項目のみを含む最小有効なリクエストボディ */
const MIN_BODY = { /* ... */ };

let validToken: string;
let expiredToken: string;

beforeAll(async () => {
    vi.stubEnv("JWT_SECRET", JWT_SECRET);
    const now = Math.floor(Date.now() / 1000);
    validToken = await sign(
        { sub: VALID_USER_ID, email: "test@example.com", iat: now, exp: now + 3600 },
        JWT_SECRET,
        "HS256",
    );
    expiredToken = await sign(
        { sub: VALID_USER_ID, email: "test@example.com", iat: now - 7200, exp: now - 3600 },
        JWT_SECRET,
        "HS256",
    );
});

afterAll(() => {
    vi.unstubAllEnvs();
});

beforeEach(() => {
    vi.mocked(userService.updateUserProfile).mockResolvedValue(undefined as never);
});
```

#### JWT トークン生成

- `jsonwebtoken` は使用しない。`sign` from `hono/jwt` を使う
- `JWT_SECRET` は `vi.stubEnv` で注入し、`beforeAll` でトークンを生成する
- `validToken`: 有効期限 +1 時間（`exp: now + 3600`）
- `expiredToken`: 有効期限 -1 時間（`exp: now - 3600`, `iat: now - 7200`）

#### MIN_BODY

```ts
const MIN_BODY = {
    name: "山田太郎",
    birthDate: "1990-01-15",
    gender: "男性",
    email: "test@example.com",
    workHistories: [
        { company: "株式会社ABC", startMonth: "2020-04", role: "エンジニア" },
    ],
};
```

#### リクエストヘルパー関数

認証トークンの有無・Content-Type 指定の繰り返しを減らすために、リクエスト送信用の関数をまとめる。

```ts
const put = (id: string, body: unknown, token?: string) => {
    return app.request(`/api/v1/users/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
    });
};
```

#### null / undefined 判定（作成時）

- **作成 API の**サービス層で任意の文字列フィールドを DB に保存する際は `|| null` を使う
- `?? null` は使わない（空文字 `""` が NULL に変換されないため）

```ts
// ✓ 正しい
phone: phone || null,      // undefined / null / "" → NULL

// ✗ 誤り
phone: phone ?? null,      // undefined → NULL、"" はそのまま ""
```

> 更新 API は `undefined`（変更なし）と `null`（値削除）を区別するため `|| null` を使わない（→ `docs/rules/coding/api.md` の「null / undefined 判定（更新時）」）。

#### サービスのモック

```ts
// 404 を返すケース
vi.mocked(userService.updateUserProfile).mockRejectedValueOnce(
    new AppError(404, "NOT_FOUND", "ユーザーが見つかりません"),
);

// 予期せぬエラー（TC-502）
vi.mocked(userService.updateUserProfile).mockRejectedValueOnce(
    new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました"),
);

// DB 接続失敗（TC-501）- plain Error を使う
vi.mocked(userService.updateUserProfile).mockRejectedValueOnce(
    new Error("DB connection failed"),
);
```

#### TC-503 の JWT_SECRET 復元

`vi.unstubAllEnvs()` を呼ぶと `JWT_SECRET` も消えるため、直後に再度スタブする。

```ts
it("TC-503: ...", async () => {
    vi.stubEnv("NODE_ENV", "production");
    // ...テスト...
    vi.unstubAllEnvs();
    vi.stubEnv("JWT_SECRET", JWT_SECRET); // 忘れずに再設定する
});
```

#### パスパラメータ（UUID 検証）のルール

- ルートの `params` に `z.string().uuid()` を使うと、非 UUID 文字列が Zod レベルで弾かれ（400/422）、サービスのモックが呼ばれない
- パラム検証で 404 を返す TC がある場合は `z.string()` を使い、サービス側で NOT_FOUND を throw する

```ts
// routes/users.ts
params: z.object({ id: z.string() }),  // 非 UUID でもサービスに到達させる
```

```ts
// テスト側でサービスに 404 を throw させる
vi.mocked(userService.updateUserProfile).mockRejectedValueOnce(
    new AppError(404, "NOT_FOUND", "ユーザーが見つかりません"),
);
const res = await put("abc", MIN_BODY, validToken);
expect(res.status).toBe(404);
```

---

### テスト仕様書と実装の整合確認

共通の確認観点は `docs/rules/common/test.md` を参照。

API ユニットテスト固有の追加確認観点：

| 観点 | 確認内容 |
|---|---|
| TC-501 | plain `Error` を使っており、メッセージをアサートしていないか |
| TC-502 | `AppError` を使っており、メッセージをアサートしているか |


---

## サービス層

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| 条件分岐（トークン有効性・重複・パスワード照合など） | クエリの絞り込み条件（→ リポジトリテスト） |
| `AppError` のステータス・コード・メッセージ | HTTP のレスポンス形状（→ API ルートテスト） |
| repository をどう呼ぶか（引数・回数・呼ばないこと） | 実際に DB へ保存されること（→ リポジトリテスト） |
| ログの出し分け（`reason` フィールドなど） | |

API ルートテストはサービスを全面モックするため、**サービスの中身を検証できるのはこの種別だけ**。ここが無いと、実装を書き換えてもテストが通り続ける状態になる。

---

### TC 番号体系

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常系（戻り値） |
| 100〜299 | 分岐（条件ごとの戻り値・ログの `reason` 等の出し分け） |
| 300〜399 | 例外（`AppError` のステータス・コード・メッセージ） |
| 400〜499 | 副作用（repository の呼び出し引数・回数・呼ばれないこと） |

---

### テスト実装

#### セットアップ

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../middleware/error.js";
import { userRepository } from "../../repositories/index.js";
import { signin } from "../../services/authService/API-AUTH-03.js";

vi.mock("../../lib/logger.js", () => ({
    getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
    initLogger: vi.fn(),
}));

vi.mock("../../repositories/index.js", () => ({
    userRepository: { findActiveByEmail: vi.fn(), findByEmail: vi.fn(), findById: vi.fn(), create: vi.fn(), updatePasswordHash: vi.fn() },
    refreshTokenRepository: { findByToken: vi.fn(), create: vi.fn(), revokeById: vi.fn(), revokeActiveByUserId: vi.fn() },
    signupTokenRepository: { findByToken: vi.fn(), revokeActiveByEmail: vi.fn(), create: vi.fn(), markUsed: vi.fn() },
    passwordResetTokenRepository: { findByToken: vi.fn(), revokeActiveByEmail: vi.fn(), create: vi.fn(), markUsed: vi.fn() },
}));

beforeEach(() => {
    vi.clearAllMocks();
});
```

#### db.transaction を使うサービスの例外

**サービスがトランザクションを開始する場合のみ `db` をモックする。** `docs/rules/common/backend.md` は「`services/` から `db` を直接呼ばない（例外はトランザクションの開始のみ）」と定めており、その例外に該当するサービスはテストでも `db.transaction` を差し替える必要がある。

| 該当 API | モックする対象 | 理由 |
|---|---|---|
| `API-AUTH-02` | `db.transaction`（コールバックを即時実行するスタブ） | ユーザー作成とトークン使用済み更新を 1 トランザクションで行うため |
| `API-AUTH-07` | 同上 | パスワード更新とトークン使用済み更新を 1 トランザクションで行うため |

```ts
vi.mock("../../db/index.js", () => ({
    db: { transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb({})) },
}));
```

これ以外のサービスは `db` をモックしない。リポジトリ経由のアクセスのみのため、`repositories/index.js` のモックで足りる。

#### 例外の検証（300〜399）

`AppError` はステータス・コード・メッセージの3つをすべて検証する。

```ts
it("TC-301: ユーザーが存在しない場合 401 を投げる", async () => {
    vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

    await expect(signin("a@example.com", "password")).rejects.toMatchObject({
        statusCode: 401,
        code: "UNAUTHORIZED",
        message: "メールアドレスまたはパスワードが正しくありません",
    });
});
```

#### 副作用の検証（400〜499）

「呼ばれたこと」だけでなく **「呼ばれないこと」** も検証する。早期 return の担保になる。

```ts
it("TC-401: 認証に失敗した場合はリフレッシュトークンを作成しない", async () => {
    vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

    await expect(signin("a@example.com", "password")).rejects.toThrow();
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
});
```

#### 注意事項

- **エラーメッセージは実装と同じ文字列をハードコードせず、API 仕様書の記載と突き合わせる。** モックが投げた値を検証するだけの構造にしない
- トランザクションを含むサービスは `db.transaction` をモックし、コールバックをそのまま実行する形にする
- `bcryptjs` の `hash` / `compare` はモックしない（実物が速く、挙動が仕様の一部のため）

