# frontend コーディング規約

frontend の実装・コードレビュー時に参照するコーディング規約。

詳細は `docs/rules/coding/screen.md` を参照。

---

## TypeScript

詳細は `/common:typescript` を参照。

frontend 固有の追加ルール：
- 型推論できる場合は明示的な型注釈を省略してよい

---

## React コンポーネント

- コンポーネントは `const`（アロー関数）で定義する
- ファイル名・コンポーネント名は PascalCase
- 1ファイル1コンポーネントを原則とする
- Props の型定義はコンポーネントの直上に記載する
- `default export` ではなく `named export` を使用する
- コンポーネントファイルの構成順序：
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

- React Hook Form + zod を使用する
- バリデーションスキーマは `shared/schemas/` を優先して使う
- `shared` に定義がない場合のみ `frontend` 内に定義する
- `Controller` を使う場合はフォーム専用ラッパーコンポーネントに切り出す
  （Input コンポーネント自体に `Controller` を含めない）

```tsx
// ❌ Input コンポーネント内に Controller を含めない
// ✅ *Field コンポーネントとして分離する（例: EmailInputField）
```

---

## shadcn/ui + Tailwind CSS

- スタイリングは Tailwind CSS のユーティリティクラスを使用する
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
- フロントとバック共通の型は `shared/types/` を使う

---

## 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| コンポーネント | PascalCase | `UserCard.tsx` |
| カスタムフック | camelCase・`use` プレフィックス | `useUserForm.ts` |
| 定数 | SCREAMING_SNAKE_CASE | `MAX_RETRY_COUNT` |
| 関数・変数 | camelCase | `fetchUserList` |
| 型・type | PascalCase | `UserCardProps` |

---

## import ルール

- 絶対パスを使用する（相対パスは同一ディレクトリ内のみ許可）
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

- **Presentational / Container** を意識する
  - Presentational：UI のみ・props で受け取る・テストしやすい
  - Container：データ取得・状態管理・Presentational に渡す
- カスタムフックにロジックを切り出す
  - コンポーネント内に複雑なロジックを書かない
  - `useXxx.ts` としてフックに分離する
- Props のバケツリレーが3階層を超えたら Context または状態管理を検討する

---

## 画面仕様書の管理

- 画面仕様書は `docs/screens/{リソース}/` で管理する（例: `docs/screens/AUTH/SCR-AUTH-01.md`）
- 画面・フックを変更した場合は対応する仕様書を合わせて更新すること
- 新規に画面を作成する場合は `docs/screens/_template.md` をコピーして仕様書も同時に作成すること

仕様書に記載する内容：
- 画面の概要（何をするものか）・URL
- 関連ファイル一覧
- バリデーションルール・フィールド定義
- 注意事項・備考（あれば）

---

## コメント・ロギング

共通規約は `/common:comment-logging` を参照。

- ロガーは `frontend/src/lib/logger.ts` の `getAppLogger(["screens", "{SCR-ID}"])` で取得する（初期化は `main.tsx` の `initLogger()`）
- `console.log` / `console.debug` は使用しない
- ボタン押下（`{ボタン名}ボタン押下`）・画面遷移・API 呼び出し失敗にログを出力する
- 変数は構造化フィールドで渡し、`catch` では必ず `message` を出す（`stack` の要否は `/common:comment-logging` の例外規定に従う）

---

## Linter / Formatter（Biome）

- Linter / Formatter は Biome を使用する（ESLint・Prettier は使用しない）
- biome.json の設定と本規約に矛盾がある場合は biome.json を優先する

```bash
# チェック
cd frontend && npm run lint

# 自動修正
cd frontend && npm run lint:fix
```

- インデント：タブ
- クォート：ダブルクォート
- `noExplicitAny`：error
- `noNonNullAssertion`：error
