# DB テスト規約

DB まわりのテストを作成・変更する際に参照する規約。**スキーマ層とリポジトリ層の2層**を扱う。

- 仕様書: `docs/tests/db/{層}/{リソース}/DB-XXX-YY.md`
- テストコード: `backend/src/tests/db/{層}/`
- 仕様書規約: `docs/rules/test-spec/db.md`
- 共通ルール: `docs/rules/common/test.md`

**ID は DB 仕様書（`docs/db/`）のテーブル ID を流用する。** 同じ ID で両層の仕様書・テストを引ける。

## 層の一覧

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| スキーマ | `backend/src/db/schema/` | 実 DB に接続しない | `docs/tests/db/schema/` | `backend/src/tests/db/schema/` |
| リポジトリ | `backend/src/repositories/` | モックなし（実 DB） | `docs/tests/db/repository/` | `backend/src/tests/db/repository/` |

スキーマ層は「Drizzle の定義が仕様どおりか」を、リポジトリ層は「DB が実際にその制約で動き、クエリが正しく絞り込むか」を担保する。**両層はセットで意味を持つ**（スキーマ層だけではマイグレーション適用漏れを検出できない）。

---

## スキーマ層

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| Drizzle のスキーマ定義が仕様どおりであること | **DB が実際にその制約で動作すること** |
| | マイグレーションの適用漏れ |
| | 手動 DDL 変更によるスキーマの乖離 |
| | クエリの絞り込み条件 |

保証しない範囲は**リポジトリ層**（本ドキュメントの後半）が実 DB に接続して担保する。

そのため仕様書の「テスト内容」は「`null` を指定して INSERT する」ではなく「**NOT NULL 制約が定義されていることを確認する**」と書く。実際に行っている検証と文言を一致させること。

---

### ファイル命名・配置

```
backend/src/tests/db/schema/DB-AUTH-01.test.ts
backend/src/tests/db/schema/DB-AUTH-03.test.ts
```

- ファイル名は対象スキーマファイルの DB ID に合わせる（`DB-XXX-YY.test.ts`）

---

### TC 番号体系

→ テスト仕様書（`docs/tests/db/schema/{リソース}/DB-XXX-YY.md`）の TC 番号と 1:1 で対応させる。

| 範囲 | 区分 | 検証するメタデータ |
|---|---|---|
| 001〜099 | NOT NULL 制約 | `column.notNull` |
| 100〜199 | 一意制約 | `column.isUnique` |
| 200〜299 | デフォルト値・自動設定 | `column.hasDefault` / `column.default` / `column.primary` / `column.onUpdateFn` |
| 300〜399 | 外部キー制約 | `getTableConfig(table).foreignKeys` |
| 400〜499 | Enum 制約 | `column.enumValues` |
| 500〜599 | インデックス | `getTableConfig(table).indexes` |

テーブルに該当する制約種別のみ `describe` を設ける。

---

### 検証方法（Drizzle メタデータ）

`drizzle-orm/pg-core` の `getTableConfig(table)` からスキーマ定義を取得して検証する。

| 取得元 | 内容 |
|---|---|
| `getTableConfig(table).columns[]` | 各カラムの定義（`name`・`notNull`・`isUnique`・`hasDefault`・`default`・`primary`・`enumValues`） |
| `getTableConfig(table).foreignKeys[]` | 外部キー。`fk.reference()` で `columns`・`foreignColumns`、`fk.onDelete` で削除時動作 |
| `getTableConfig(table).indexes[]` | インデックス。`idx.config` で `name`・`columns`・`unique` を取得 |

---

### セットアップテンプレート

共通ヘルパー（`backend/src/tests/db/schema/_schemaHelpers.ts`）:

```ts
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";

/** テーブルからカラム定義（メタデータ）を名前で取得する */
export const getColumn = (table: PgTable, name: string) => {
    const column = getTableConfig(table).columns.find((c) => c.name === name);
    if (!column) throw new Error(`column not found: ${name}`);
    return column;
};

/** テーブルのインデックス定義（名前・対象カラム・unique 種別）を取得する */
export const getIndexes = (table: PgTable) => {
    return getTableConfig(table).indexes.map((idx) => ({
        name: idx.config.name,
        columns: idx.config.columns.map((c) => ("name" in c ? c.name : String(c))),
        unique: idx.config.unique,
    }));
};

/** テーブルの外部キー定義を取得する */
export const getForeignKeys = (table: PgTable) => {
    return getTableConfig(table).foreignKeys.map((fk) => {
        const ref = fk.reference();
        return {
            columns: ref.columns.map((c) => c.name),
            foreignColumns: ref.foreignColumns.map((c) => c.name),
            onDelete: fk.onDelete,
        };
    });
};
```

テストファイル（例: `DB-AUTH-01.test.ts`）:

```ts
import { describe, expect, it } from "vitest";
import { users } from "../../../db/schema.js";
import { getColumn } from "./_schemaHelpers.js";

describe("DB-AUTH-01 users スキーマ制約", () => {
    describe("NOT NULL 制約（001〜099）", () => {
        it("TC-001: email が NOT NULL 制約を持つこと", () => {
            expect(getColumn(users, "email").notNull).toBe(true);
        });
    });
});
```

---

### 各制約の検証パターン

#### NOT NULL 制約（001〜099）

```ts
// TC-001: null 指定 → NOT NULL 制約を宣言していること
expect(getColumn(users, "email").notNull).toBe(true);

// TC-002: 省略 → NOT NULL かつデフォルト値を持たない（省略で違反になる）こと
const email = getColumn(users, "email");
expect(email.notNull).toBe(true);
expect(email.hasDefault).toBe(false);
```

> デフォルト値を持つ NOT NULL カラム（`created_at` 等）は「省略」時にデフォルトが入るため、仕様書と同様に「null 指定」のケースのみを設ける。

#### 一意制約（100〜199）

```ts
// TC-101
expect(getColumn(signupTokens, "token").isUnique).toBe(true);
```

#### デフォルト値・自動設定（200〜299）

```ts
// TC-201: id（UUID・主キー）
const id = getColumn(users, "id");
expect(id.hasDefault).toBe(true);
expect(id.primary).toBe(true);

// 固定値のデフォルト（値まで検証する）
expect(getColumn(users, "role").default).toBe("MEMBER");

// タイムスタンプのデフォルト（現在時刻）
expect(getColumn(users, "created_at").hasDefault).toBe(true);

// 更新時の自動設定（$onUpdate）
expect(typeof getColumn(users, "updated_at").onUpdateFn).toBe("function");
```

#### 外部キー制約（300〜399）

```ts
// TC-301
const fks = getForeignKeys(refreshTokens);
expect(fks).toContainEqual({
    columns: ["user_id"],
    foreignColumns: ["id"],
    onDelete: "cascade",
});
```

#### Enum 制約（400〜499）

```ts
// TC-401: Enum 定義値が仕様どおりであること
expect(getColumn(users, "role").enumValues).toEqual(["ADMIN", "MEMBER"]);
```

---

## リポジトリ層

### この種別が保証すること

| 保証する | 保証しない |
|---|---|
| WHERE 句の絞り込みが正しいこと（論理削除・失効済みの除外など） | ビジネスロジックの分岐（→ サービステスト） |
| INSERT / UPDATE が意図した値を保存すること | HTTP のステータス・レスポンス形状（→ API ルートテスト） |
| `executor` を渡したときトランザクションに参加すること | スキーマ定義の制約そのもの（→ スキーマ層） |

スキーマ層は「Drizzle の定義にそう書いてあること」を確認する層で、実際に DB がそう振る舞うかは検証しない。マイグレーション適用漏れや手動 DDL 変更はこのリポジトリ層で検出する。

---

### ファイル命名・配置

```
backend/src/tests/db/repository/DB-AUTH-01.test.ts
```

- ファイル名は対象テーブルの DB ID に合わせる（`DB-XXX-YY.test.ts`）。リポジトリ名ではなくテーブル ID を使う

---

### テスト用 DB

`backend/vitest.config.ts` の `TEST_DATABASE_URL`（既定 `postgresql://postgres:password@db:5432/app_db_test`）を使う。

既定値は **devcontainer 内から見た接続先**（`.env` の `DATABASE_URL` と同じ流儀）。`.devcontainer/docker-compose.yml` は postgres を `db` サービスとして定義し、ホストへは `15432:5432` で公開している。

```bash
# 初回のみ（devcontainer 内で実行）: テスト用 DB を作成してマイグレーションを適用する
createdb -h db -U postgres app_db_test
DATABASE_URL=postgresql://postgres:password@db:5432/app_db_test \
  npm run db:migrate --workspace=backend
```

> マイグレーションで指定する変数は **`DATABASE_URL`**（`TEST_DATABASE_URL` ではない）。`backend/src/db/migrate.ts` が読むのは `DATABASE_URL` であり、`TEST_DATABASE_URL` を渡しても無視されて `.env` の開発用 DB にマイグレーションが適用されてしまう。`db:migrate` が使う `dotenv -e ../.env` は `-o` を付けていないため、外から与えた `DATABASE_URL` を上書きしない。

ホスト（devcontainer の外）から実行する場合は、公開ポート経由の接続先で上書きする。

```bash
cd backend && TEST_DATABASE_URL=postgresql://postgres:password@localhost:15432/app_db_test \
  npm run test:run
```

- **本番・開発用の DB を指してはならない。** テストは各ケースの前にテーブルを truncate する
- テスト間の独立性を保つため、`beforeEach` で対象テーブルを truncate する

```ts
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../db/index.js";
import { users } from "../../../db/schema.js";

beforeEach(async () => {
    await db.delete(users);
});
```

---

### TC 番号体系

| 範囲 | 区分 | 検証すること |
|---|---|---|
| 001〜099 | 取得系 | 条件に一致するレコードを返す・一致しなければ `undefined` |
| 100〜199 | 絞り込み条件 | **除外されるべきレコードが返らないこと** |
| 200〜299 | 登録・更新 | 保存された値・戻り値・更新対象が限定されていること |
| 300〜399 | トランザクション | `executor` を渡したときの参加・ロールバック |

**100番台がこの種別の中心。** `isNull(users.deletedAt)` のような条件が欠落しても取得系（001番台）のテストは通ってしまうため、「退会済みユーザーを作成して検索し、返らないこと」を必ず検証する。

---

### テスト実装

#### 基本形

```ts
describe("DB-AUTH-01 userRepository", () => {
    describe("取得系（001〜099）", () => {
        it("TC-001: メールアドレスが一致するユーザーを返す", async () => {
            await db.insert(users).values({ email: "a@example.com", passwordHash: "x", role: "MEMBER" });

            const user = await userRepository.findActiveByEmail("a@example.com");

            expect(user?.email).toBe("a@example.com");
        });
    });

    describe("絞り込み条件（100〜199）", () => {
        it("TC-101: 退会済みユーザーは返さない", async () => {
            await db.insert(users).values({
                email: "deleted@example.com",
                passwordHash: "x",
                role: "MEMBER",
                deletedAt: new Date(),
            });

            const user = await userRepository.findActiveByEmail("deleted@example.com");

            expect(user).toBeUndefined();
        });
    });
});
```

#### 注意事項

- **モックは使わない。** ロガーも含めて実物を動かす（ログ出力が邪魔な場合のみロガーをモックしてよい）
- テストデータは各テスト内で INSERT する。共有フィクスチャは作らない（ケース間の依存を生むため）
- 日時を含む検証は `expiresAt: new Date(Date.now() - 1000)` のように相対値で作る
- トランザクション TC は `db.transaction` の中で repository を呼び、意図的に throw してロールバックを確認する

---

## テスト実行

両層に共通。

```bash
# backend/ で実行
npm run test          # watch モード
npm run test:run      # 1 回実行（CI 用）
npm run test:coverage # カバレッジ付き
```

