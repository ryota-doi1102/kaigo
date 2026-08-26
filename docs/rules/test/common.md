# 共通処理テスト規約

複数箇所から使われ、**特定の DB・API・SCR ID に紐づかない実装**のテスト規約。

- 仕様書: `docs/tests/common/backend/COMMON-BE-XX.md`・`docs/tests/common/frontend/COMMON-FE-XX.md`
- テストコード: `backend/src/tests/common/`・`frontend/src/tests/common/`
- 仕様書規約: `docs/rules/test-spec/common.md`
- 共通ルール: `docs/rules/common/test.md`

**ID は層ごとに `COMMON-BE-{連番2桁}`（backend）／`COMMON-FE-{連番2桁}`（frontend）で新規採番する。** 他の4分類と違い、流用できる実体 ID を持たないため。層ごとに独立した連番とする。

## 対象の一覧

| 対象 | 種別 | 実装 | モック境界 | 配置 |
|---|---|---|---|---|
| 共通処理（backend） | 共通処理・ミドルウェア | `backend/src/lib/`・`backend/src/middleware/`・`shared/` | 最小限のモック | `backend/src/tests/common/` |
| 共通処理（frontend） | 共通処理 | `frontend/src/lib/{auth,logger,utils}.ts`・`frontend/src/hooks/`・`frontend/src/routes.tsx` | 最小限のモック | `frontend/src/tests/common/` |
| API クライアント | API クライアント | `frontend/src/lib/api/` | `fetch` をモック | `frontend/src/tests/common/` |
| 状態管理 | 状態管理 | `frontend/src/contexts/` | 依存をモック | `frontend/src/tests/common/` |
| 共通コンポーネント | 共通コンポーネント | `frontend/src/components/common/`・`components/shadcn/custom/` | 依存をモック | `frontend/src/tests/common/` |

「種別」は仕様書の対象モジュール表と `docs/tests/common/_test_list.md` の種別列に記載する語彙。

「利用箇所数」は**その実装を利用する側のモジュール数**を指す。登録・初期化のみを行う箇所（`index.ts` の `app.onError(errorHandler)`、`main.tsx` の `initLogger()` 等）は数えない。`docs/tests/common/_test_list.md` の「対象外」節に挙げた未使用・未完成の参照元も除く。

`frontend/src/components/shadcn/original/` は shadcn の生成物のため**対象外**。

## TC 番号体系

対象の形が一定でないため、**全対象で共通の3区分**を使う。

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常系 |
| 100〜299 | 分岐・境界値 |
| 300〜399 | 例外 |

対象別の当てはめ方:

| 対象 | 001〜099 | 100〜299 | 300〜399 |
|---|---|---|---|
| 共通処理 | 期待どおりの戻り値 | 空文字・null・上限値 | 不正入力時の例外 |
| API クライアント | リクエスト形状・成功レスポンスの変換 | 4xx・5xx のエラー変換 | 通信失敗 |
| 状態管理 | 初期状態・更新後の状態 | 空配列・重複追加・上限 | Provider 外での使用 |
| 共通コンポーネント | 既定の props での表示 | props のバリエーション・空データ | 必須 props 欠落 |
| ミドルウェア | 正常系の通過 | 条件ごとの分岐 | 認証・認可エラー |

---

## 共通処理（純粋関数・ミドルウェア）

### この種別を設ける理由

共通処理は利用箇所が多いほど壊れたときの影響が広い。一方で他のテストからは**モック対象になりやすく**、結果として最も検証されない層になりがちである。利用箇所の多いものから優先して TC を設ける。

---

### テスト実装

#### 純粋関数

モックせず直接呼ぶ。境界値を必ず含める。

```ts
import { describe, expect, it } from "vitest";
import { maskEmail } from "@shared/utils/index.js";

describe("COMMON-BE-01 maskEmail", () => {
    describe("正常系（001〜099）", () => {
        it("TC-001: ローカル部の先頭1文字だけ残してマスクする", () => {
            expect(maskEmail("test@example.com")).toBe("t***@example.com");
        });
    });

    describe("分岐・境界値（100〜299）", () => {
        it("TC-101: @ を含まない文字列は全体をマスクする", () => {
            expect(maskEmail("no-at-sign")).toBe("***");
        });
    });
});
```

#### ミドルウェア

Hono のテスト用アプリに組み込んで検証する。

```ts
const app = new OpenAPIHono();
app.use("/protected", requireAuth());
app.get("/protected", (c) => c.json({ userId: c.get("authUser").userId }));
app.onError(errorHandler);
```

#### 注意事項

- **ロガーはモックしない。** ロガー自体がこの種別の対象であり、他種別でモックされている分ここで担保する
- Zod スキーマは `safeParse` の結果（`success` とメッセージ）を検証する。`renderHook` は使わない
- 環境変数に依存する処理は `vi.stubEnv` で制御し、`afterEach` で `vi.unstubAllEnvs()` する


---

## API クライアント

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| リクエストのパス・メソッド・ヘッダー・ボディ | 画面での使われ方（→ 画面ロジック・システムテスト） |
| 成功レスポンスの変換（`data` の取り出し等） | サーバー側の挙動（→ API ルートテスト） |
| エラー変換（4xx・5xx を `ApiError` に変換すること） | |
| 通信失敗時の挙動 | |

`apiFetch` は全 API 呼び出しの土台のため、ここが壊れると全画面に波及する。

---

### テスト実装

#### セットアップ

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signin } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
    vi.unstubAllGlobals();
});

/** 成功レスポンスを返す fetch モック */
const ok = (data: unknown, status = 200) =>
    new Response(JSON.stringify({ status_code: status, is_success: true, data }), {
        status,
        headers: { "content-type": "application/json" },
    });

/** エラーレスポンスを返す fetch モック */
const ng = (status: number, code: string, messages: string[]) =>
    new Response(JSON.stringify({ status_code: status, is_success: false, error: { code, messages } }), {
        status,
        headers: { "content-type": "application/json" },
    });
```

#### リクエスト形状の検証（001〜099）

```ts
it("TC-001: POST /api/v1/auth/signin に email と password を送る", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(ok({ accessToken: "a", refreshToken: "r" }));

    await signin("a@example.com", "password");

    expect(fetch).toHaveBeenCalledWith(
        "/api/v1/auth/signin",
        expect.objectContaining({
            method: "POST",
            body: JSON.stringify({ email: "a@example.com", password: "password" }),
        }),
    );
});
```

#### エラー変換の検証（100〜299）

エラーコード・メッセージは **API 仕様書の記載と一致させる**。

```ts
it("TC-201: 401 のとき ApiError に変換して投げる", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
        ng(401, "UNAUTHORIZED", ["メールアドレスまたはパスワードが正しくありません"]),
    );

    await expect(signin("a@example.com", "x")).rejects.toBeInstanceOf(ApiError);
});
```

#### 注意事項

- `fetch` は `vi.stubGlobal` で差し替え、`afterEach` で `vi.unstubAllGlobals()` する
- レスポンスは `new Response(...)` で組み立てる。プレーンオブジェクトを返すと `res.json()` が動かない
- 認証トークンをヘッダーに載せる関数は、トークン取得元（`lib/auth.ts`）をモックする


---

## 状態管理

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| 初期状態 | 状態を表示するコンポーネントの見た目（→ 共通コンポーネント・システムテスト） |
| 更新関数を呼んだあとの状態 | API 通信の中身（→ API クライアントテスト） |
| Provider 外で使ったときのエラー | |

---

### テスト実装

```tsx
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JobsProvider, useJobs } from "@/contexts/JobsContext";

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <JobsProvider>{children}</JobsProvider>
);

describe("COMMON-FE-XX JobsContext", () => {
    describe("正常系（001〜099）", () => {
        it("TC-001: 初期状態ではジョブが空である", () => {
            const { result } = renderHook(() => useJobs(), { wrapper });

            expect(result.current.jobs).toEqual([]);
        });
    });

    describe("例外（300〜399）", () => {
        it("TC-301: Provider の外で使うとエラーを投げる", () => {
            expect(() => renderHook(() => useJobs())).toThrow();
        });
    });
});
```

#### 注意事項

- 状態を変える操作は必ず `act()` で囲む
- Provider が内部でポーリングする場合は `vi.useFakeTimers()` で時間を制御し、`afterEach` で `vi.useRealTimers()` に戻す
- Provider 外での使用を検証する TC（300番台）は、`useContext` が `null` を返す実装に対する回帰テストになるため必ず設ける


---

## 共通コンポーネント

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| props に応じた表示の切り替え | 画面全体の挙動（→ システムテスト） |
| 操作に対するコールバックの呼び出し | 業務ロジック |
| 表示・非表示の制御（認証ガード等） | |

---

### テスト実装

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeleteConfirmDialog } from "@/components/shadcn/custom/DeleteConfirmDialog";

describe("COMMON-FE-XX DeleteConfirmDialog", () => {
    describe("正常系（001〜099）", () => {
        it("TC-001: open が true のときダイアログを表示する", () => {
            render(<DeleteConfirmDialog open onConfirm={vi.fn()} onCancel={vi.fn()} />);

            expect(screen.getByRole("dialog")).toBeInTheDocument();
        });
    });

    describe("分岐・境界値（100〜299）", () => {
        it("TC-101: 削除ボタンを押すと onConfirm が呼ばれる", async () => {
            const onConfirm = vi.fn();
            const user = userEvent.setup();
            render(<DeleteConfirmDialog open onConfirm={onConfirm} onCancel={vi.fn()} />);

            await user.click(screen.getByRole("button", { name: "削除" }));

            expect(onConfirm).toHaveBeenCalledOnce();
        });
    });
});
```

#### 注意事項

- 要素の取得はアクセシブルなクエリ（`getByRole` → `getByLabelText` → `getByText`）を優先する
- 操作は `userEvent` を使う（`fireEvent` は使わない）
- ルーティングに依存するコンポーネント（`RequireAuth` 等）は `MemoryRouter` で包む

