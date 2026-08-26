# backend DB コーディング規約

Drizzle ORM を使用したデータベース操作のコーディング規約。

詳細は `docs/rules/coding/db.md` を参照。

---

## Drizzle ORM ルール

- スキーマ定義はテーブル単位で `src/db/schema/DB-{リソース}-{連番2桁}.ts` に分割する
- `src/db/schema.ts` は `src/db/schema/index.ts` の再エクスポートのみを行う
- テーブル名は snake_case（`users`, `user_profiles`）
- カラム名は snake_case（`created_at`, `user_id`）
- TypeScript 側の変数名は camelCase にマッピングする

**スキーマ定義例（`src/db/schema/DB-AUTH-01.ts`）：**

```ts
import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core"

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
```

---

## ユーザー参照

ユーザーの実体は環境によって異なる。ローカル開発環境はこのアプリの `users`（DB-AUTH-01）、本番環境は Gatekeeper（別アプリ）の DB がユーザーの実体となり、**本番環境ではこのアプリの `users` にレコードが登録されない**。そのためユーザーIDを持つ業務テーブルには `references()` を付けない（詳細: `docs/db/_user.md`）。

```ts
// ✅ 業務テーブル: FK を張らず、index のみ付与する
export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // ローカルは users.id、本番は Gatekeeper が採番した userId が入る
    userId: uuid("user_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("posts_user_id_idx").on(table.userId)],
)

// ❌ 本番では参照先レコードが自DBに存在せず、INSERT が必ず失敗する
userId: uuid("user_id")
  .notNull()
  .references(() => users.id, { onDelete: "cascade" }),
```

`users.id` への `references()` を使ってよいのは、ローカル開発環境の認証機能専用テーブルに限る（現状は `refresh_tokens`（DB-AUTH-03）のみ）。

---

## クエリルール

- 生の SQL は使用禁止（Drizzle のクエリビルダーを使う）
- N+1 問題を避けるため関連データは join で取得する
- 大量データを扱う場合はページネーションを必ず実装する
- トランザクションが必要な処理は `db.transaction()` を使用する
- 論理削除済みレコードを除外するため `isNull(table.deletedAt)` を WHERE に付ける
- `users` テーブルを join してユーザー情報を取得しない。本番環境ではレコードが存在せず結果が空になるため、ユーザー自身の情報は認証コンテキスト（Gatekeeper Introspection 由来の値）から取得する

---

## DB 実装フロー

テーブルを追加・変更する際は以下の手順を順番に実行すること。

### 1. DB 仕様書を読む

- 仕様書は `docs/db/` 配下の Markdown ファイルで管理する
- 実装前に対象の仕様書を必ず読み込み、テーブル定義・カラム・制約を把握する

### 2. スキーマを実装する

- `src/db/schema/DB-{リソース}-{連番2桁}.ts` にテーブル定義を追加し、`src/db/schema/index.ts` から再エクスポートする
- 仕様書のカラム定義・制約・インデックスに従って実装する

### 3. マイグレーションを実行する

- スキーマ変更は必ずマイグレーションファイルを生成する
- マイグレーションファイルは手動で編集しない
- 手順：
  1. `schema/DB-XXX-YY.ts` を変更する
  2. `npm run db:generate` でマイグレーションファイルを生成する
  3. `npm run db:migrate` でマイグレーションを実行する
- スキーマ変更とマイグレーションファイルは同一コミットに含めること
- 本番環境への適用前に必ずバックアップを取ること

### 4. テーブル一覧（_table_list.md）を更新する

- `docs/db/_table_list.md` に追加・変更したテーブルを記載する
- フォーマット:

```markdown
| ID | テーブル名 | 状態 | ファイル | 説明 |
|---|---|---|---|---|
| DB-AUTH-01 | users | 有効 | docs/db/AUTH/DB-AUTH-01.md | ユーザー |
```

---

## 環境変数

- DB 接続情報は必ず環境変数で管理する（コードにハードコードしない）
- `DATABASE_URL` を使用する
- `.env` は `.gitignore` に含めること
- 変数を追加したらリポジトリルートの `.env.local.example`・`.env.production.example` の両方に変数名と説明を記載すること
