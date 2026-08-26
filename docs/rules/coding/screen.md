# frontend コーディング規約

## TypeScript

→ `docs/rules/common/typescript.md` を参照。

| ルール | 内容 |
|---|---|
| 型推論 | 推論できる場合は型注釈を省略してよい |

---

## React コンポーネント

- 関数の定義には `const` を用いる（アロー関数）
- ファイル名・コンポーネント名は PascalCase
- 1ファイル1コンポーネントを原則とする
- Props の型定義はコンポーネントの直上に記載する
- `named export` を使用する（`default export` は使わない）

**ファイル構成順序**

1. import
2. 型定義（Props 等）
3. コンポーネント本体
4. export

```tsx
type Props = {
  name: string
  onClick: () => void
}

export const UserCard = ({ name, onClick }: Props) => {
  return <div onClick={onClick}>{name}</div>
}
```

---

## フォーム

- **React Hook Form + zod** を使用する
- バリデーションスキーマは `shared/schemas/` を優先して使う
- `shared` に定義がない場合のみ `frontend` 内に定義する
- `Controller` を使う場合はフォーム専用ラッパーコンポーネント（`*Field`）に切り出す

```tsx
// ✅ Controller は EmailInputField のような *Field コンポーネントに分離
<EmailInputField name="email" control={control} required />

// ❌ Controller を Input コンポーネント自体に含めない
```

---

## shadcn/ui + Tailwind CSS

- スタイリングは **Tailwind CSS のユーティリティクラス** のみ使用する
- カスタム CSS ファイルは作成しない
- shadcn/ui のコンポーネントは `Field` でラップしてから使用する
- クラス名の結合には `cn()` ユーティリティを使用する

```tsx
import { cn } from "@/lib/utils"

<div className={cn("flex items-center gap-2", className)} />
```

---

## ディレクトリ構成

```
frontend/src/
├── components/
│   ├── common/     # レイアウト・共通コンポーネント（Header・SideMenu・RequireAuth 等）
│   └── shadcn/
│       ├── original/  # shadcn/ui のオリジナル
│       └── custom/    # プロジェクト固有の拡張（入力フィールド等）
├── contexts/       # React Context
├── hooks/          # 画面横断のカスタムフック（useXxx.ts）
├── lib/            # API クライアント・認証・ユーティリティ
├── pages/          # ページコンポーネント（{画面}/index.tsx + useXxx.ts）
└── tests/          # ユニットテスト（screen/{logic,system}・common）
```

- 画面固有のフックはページと同じディレクトリに置く（`pages/auth/SignIn/useSignIn.ts`）
- ページコンポーネントは `index.tsx` に置き、`export const XxxPage` で named export する

> フロントとバック共通の型は `shared/types/`、スキーマは `shared/schemas/` を使う。

---

## アーキテクチャの層

一般的なフロントエンド4層は、このプロジェクトでは以下に対応する。

| 層 | 対応する実装 | 責務 |
|---|---|---|
| **UIコンポーネント**（表示・操作） | `pages/{画面}/index.tsx`<br>`components/common/`<br>`components/shadcn/{original,custom}/` | 見た目と操作の受け口。フックから受け取った値を描画し、イベントをフックに渡す |
| **状態管理**（Store / State） | **専用ディレクトリを持たない**（下記参照） | 画面・アプリの状態保持 |
| **ロジック層**（カスタム Hook / Utility 関数） | `pages/{画面}/use{画面}.ts`<br>`hooks/`<br>`lib/{utils,auth,logger}.ts`<br>`shared/{schemas,utils}/` | バリデーション・API 呼び出しの制御・画面遷移・フォームデータの変換 |
| **API通信層**（Repository / API Client） | `lib/api/client.ts`（土台）<br>`lib/api/{auth,users}.ts`（リソース別） | HTTP リクエストの組み立て・レスポンスの変換・エラーの `ApiError` 化 |

### 状態管理を独立させていない

**このプロジェクトは状態管理ライブラリ（Redux・Zustand 等）を使わず、状態管理層に相当する独立したディレクトリを持たない。** 状態は種類ごとに以下へ分散し、大半はロジック層（カスタムフック）の内側に閉じている。

| 状態の種類 | 置き場所 | 例 |
|---|---|---|
| フォーム状態 | React Hook Form の `useForm`（画面フック内） | `useSignIn.ts` の `form` |
| 画面ローカル状態 | `useState`（画面フック内） | `useSignIn.ts` の `error` |
| グローバル状態 | `contexts/` の React Context | `JobsContext.tsx`（ジョブの進捗） |
| 永続状態 | `lib/auth.ts`（localStorage） | アクセストークン・リフレッシュトークン |

そのため図の「UIコンポーネント → 状態管理 → ロジック層」という縦の並びは、実際には**状態管理がロジック層の内側にある**形になる。

```
UIコンポーネント  →  ロジック層（状態を内包）  →  API通信層
```

- **画面の業務状態（入力値・API の結果・エラー）を UIコンポーネントに置かない。** 画面フック（`use{画面}.ts`）に持たせ、コンポーネントは戻り値を描画するだけにする
- 表示だけに閉じた状態（パスワードの表示切替・アコーディオンの開閉など）はコンポーネント内の `useState` でよい。判断基準は「テストで検証したい状態かどうか」
- 複数画面で状態を共有する必要が出た場合のみ `contexts/` に Context を追加する
- Context が増えて相互依存し始めたら、そこで初めて状態管理ライブラリの導入を検討する

### 依存の向き

```
pages/*/index.tsx  →  pages/*/use*.ts  →  lib/api/*  →  fetch
        ↓                    ↓                ↓
   components/        hooks/ ・ lib/utils ・ shared/（全層から参照可）
                             contexts/
```

- 逆向きの依存を作らない（`lib/api/` からコンポーネントを import しない）
- 層を飛ばさない（コンポーネントから `lib/api/` を直接呼ばず、必ず画面フック経由にする）
- `lib/api/{リソース}.ts` は必ず `lib/api/client.ts` の `apiFetch` を経由する（`fetch` を直接呼ばない）

### 層とテスト分類の対応

各層は、テスト5分類（`/common:test`）のいずれかが担当する。

| 層 | テスト分類 / 層 | テストコード |
|---|---|---|
| UIコンポーネント（画面本体） | screen / システム | `frontend/src/tests/screen/system/` |
| UIコンポーネント（共通・shadcn custom） | common / frontend | `frontend/src/tests/common/` |
| ロジック層（画面フック・Zod スキーマ）＋状態管理 | screen / ロジック | `frontend/src/tests/screen/logic/` |
| ロジック層（`hooks/`・`lib/`）・状態管理（`contexts/`）・API通信層 | common / frontend | `frontend/src/tests/common/` |

**状態管理は独立していないため、専用のテスト分類も設けない。** 画面の状態は screen / ロジック層、Context は common / frontend で検証する。

`components/shadcn/original/` は shadcn/ui の生成物のためテスト対象外。

---

## 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| コンポーネント | PascalCase | `UserCard.tsx` |
| カスタムフック | camelCase・`use` プレフィックス | `useUserForm.ts` |
| 定数 | SCREAMING_SNAKE_CASE | `MAX_RETRY_COUNT` |
| 関数・変数 | camelCase | `fetchUserList` |
| 型（type） | PascalCase | `UserCardProps` |

---

## import ルール

- **絶対パスを使用する**（相対パスは同一ディレクトリ内のみ許可）
- import の順序：
  1. React
  2. 外部ライブラリ
  3. `@shared/`
  4. `@/`（内部モジュール）
  5. 相対パス（`./`）

```ts
import { useState } from "react"

import { useForm } from "react-hook-form"

import type { User } from "@shared/types/user"

import { Button } from "@/components/shadcn/original/button"

import { formatDate } from "./utils"
```

---

## コンポーネント設計

### Presentational / Container

| 種別 | 役割 |
|---|---|
| Presentational | UI のみ・props で受け取る・テストしやすい |
| Container | データ取得・状態管理・Presentational に渡す |

### カスタムフックへの分離

- コンポーネント内に複雑なロジックを書かない
- `useXxx.ts` としてフックに分離する

### useCallback

- フック内やコンポーネント内の関数定義には `useCallback` を積極的に使用する

```ts
const onSubmit = useCallback(async (data: FormInput) => {
  // ...
}, [navigate])
```

### Props のバケツリレー

- 3階層を超えたら Context または状態管理を検討する

---

## 画面仕様書の管理

- 画面仕様書は `docs/screens/{リソース}/` で管理する（例: `docs/screens/AUTH/SCR-AUTH-01.md`）
- 画面・フックを変更した場合は対応する仕様書を合わせて更新すること
- 新規に画面を作成する場合は `docs/screens/_template.md` をコピーして仕様書も同時に作成すること

---

## コメント・ロギング

共通規約は `docs/rules/common/comment-logging.md` を参照。

- ロガーは `frontend/src/lib/logger.ts` の `getAppLogger(["screens", "{SCR-ID}"])` で取得する（初期化は `main.tsx` の `initLogger()` で一度だけ行う）
- `console.log` / `console.debug` は使用しない
- ボタン押下（`{ボタン名}ボタン押下`）・画面遷移・API 呼び出し失敗にログを出力する
- 変数はメッセージに埋め込まず構造化フィールドで渡し、`catch` では必ず `message` を出す（`stack` の要否は `docs/rules/common/comment-logging.md` の例外規定に従う）

---

## フロントエンドテスト

### テストフレームワーク

- **Vitest** + **@testing-library/react** + **@testing-library/user-event** を使用する
- `globals: false` のため `describe` / `it` / `expect` / `vi` は `vitest` からインポートする

```ts
import { describe, expect, it, vi } from "vitest"
```

### ディレクトリ構成・命名規則

```
frontend/src/tests/
├── screen/
│   ├── logic/   # 画面ロジック層（SCR-XXX-YY.test.ts）
│   └── system/  # システム層（SCR-XXX-YY.test.tsx）
└── common/      # 共通処理（COMMON-FE-XX.test.ts）
```

- テストファイルは上記の層ごとのディレクトリに配置する（実装ファイルと同ディレクトリに置かない）
- ファイル名は対象画面の SCR-ID と同名に `.test.ts` を付与する（例: `SCR-AUTH-01.test.ts`）
- 1画面のスキーマテストとフックテストを同一ファイルにまとめる（詳細は `docs/rules/test/screen.md`）

### スキーマテスト

- `safeParse()` でバリデーション結果を検証する
- エラーメッセージは `error.issues[0].message` で確認する

```ts
import { describe, expect, it } from "vitest"
import { signinFormSchema } from "@shared/schemas/auth"

describe("signinFormSchema", () => {
  describe("email", () => {
    it("空文字の場合 invalid になる", () => {
      const result = signinFormSchema.safeParse({ email: "", password: "Test1234" })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("メールアドレスは必須項目です")
      }
    })
  })
})
```

### フックテスト

- `renderHook()` でフックをレンダリングする
- 非同期処理は `act()` でラップする
- API 関数・`useNavigate` は `vi.mock()` でモックする

```ts
import { describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import { useSignIn } from "@/pages/auth/SignIn/useSignIn"
import * as authApi from "@/lib/api/auth"

const mockNavigate = vi.fn()

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/lib/api/auth")

describe("useSignIn", () => {
  it("送信成功後に navigate が呼ばれる", async () => {
    vi.mocked(authApi.signin).mockResolvedValue({
      accessToken: "access",
      refreshToken: "refresh",
    })
    const { result } = renderHook(() => useSignIn())
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockNavigate).toHaveBeenCalledWith("/users/list")
  })
})
```

### テスト実行コマンド

```bash
# frontend/ で実行
npm run test:run        # 全テスト実行
npm run test:coverage  # カバレッジ付き実行
```

---

## Linter / Formatter

Biome を使用しています。

| 設定 | 値 |
|---|---|
| インデント | タブ |
| クォート | ダブルクォート |
| `noExplicitAny` | error |
| `noNonNullAssertion` | error |

```bash
# チェック
npm run lint --workspace=frontend

# 自動修正
npm run lint:fix --workspace=frontend
```
