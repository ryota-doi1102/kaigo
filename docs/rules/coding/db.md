# backend DB コーディング規約

---

## TypeScript 共通ルール

→ `docs/rules/common/typescript.md` を参照。

---

## DB 実装（Drizzle ORM）

### スキーマ定義

- スキーマ定義はテーブル単位で `src/db/schema/DB-{リソース}-{連番2桁}.ts` に分割する
- `src/db/schema.ts` は `src/db/schema/index.ts` の再エクスポートのみを行う
- テーブル名・カラム名は snake_case
- TypeScript 側の変数名は camelCase にマッピングする

```ts
// src/db/schema/DB-AUTH-01.ts
import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core"

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
```

### ユーザー参照

ユーザーの実体は環境によって異なる。ローカル開発環境はこのアプリの `users`（DB-AUTH-01）、本番環境は Gatekeeper（ユーザー・権限を一元管理する別アプリ）の DB がユーザーの実体となり、**本番環境ではこのアプリの `users` にレコードが登録されない**。そのためユーザーIDを持つ業務テーブルには `references()` を付けない（詳細: `docs/db/_user.md`・`docs/overview.md`）。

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

### クエリルール

- 生の SQL は使用禁止（Drizzle のクエリビルダーを使う）
- N+1 問題を避けるため関連データは join で取得する
- 大量データを扱う場合はページネーションを必ず実装する
- トランザクションが必要な処理は `db.transaction()` を使用する
- 論理削除済みレコードを除外するため `isNull(table.deletedAt)` を WHERE に付ける
- `users` テーブルを join してユーザー情報を取得しない。本番環境ではレコードが存在せず結果が空になるため、ユーザー自身の情報は認証コンテキスト（Gatekeeper Introspection 由来の値）から取得する

### マイグレーション

```bash
# 1. schema/DB-XXX-YY.ts を変更する
# 2. マイグレーションファイルを生成
npm run db:generate

# 3. マイグレーションを実行
npm run db:migrate
```

- マイグレーションファイルは手動で編集しない
- スキーマ変更とマイグレーションファイルは同一コミットに含めること
- 本番環境への適用前に必ずバックアップを取ること

### DB 実装フロー

テーブルを追加・変更する際は以下の手順を順番に実行する。

1. **DB 仕様書を読む** — `docs/db/` 配下の仕様書でテーブル定義・カラム・制約を確認する
2. **スキーマを実装する** — `src/db/schema/DB-{リソース}-{連番2桁}.ts` にテーブル定義を追加し、`src/db/schema/index.ts` から再エクスポートする
3. **マイグレーションを実行する** — `npm run db:generate` → `npm run db:migrate`
4. **テーブル一覧を更新する** — `docs/db/_table_list.md` に追加・変更したテーブルを記載する

---

## ディレクトリ構成

```
backend/
├── src/
│   └── db/
│       ├── schema/
│       │   ├── DB-AUTH-01.ts   # テーブル単位のスキーマ定義
│       │   └── index.ts        # 各スキーマの再エクスポート
│       ├── schema.ts   # schema/index.ts の再エクスポートのみ
│       └── index.ts    # DB 接続
├── drizzle/            # 生成されたマイグレーションファイル（手動編集禁止）
└── drizzle.config.ts
```

---

## 環境変数

- DB 接続情報は必ず環境変数で管理する（コードにハードコードしない）
- `DATABASE_URL` を使用する
- `.env` は `.gitignore` に含めること
- 変数を追加したらリポジトリルートの `.env.local.example`・`.env.production.example` の両方に変数名と説明を記載すること
