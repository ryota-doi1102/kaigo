# DB 仕様書規約

DB 仕様書を作成・変更する際に参照する規約。

詳細は `docs/rules/spec/db.md` を参照。

---

## ファイル命名・配置

```
docs/db/AUTH/DB-AUTH-01.md
docs/db/AUTH/DB-AUTH-02.md
```

- ID 体系: `DB-{リソース}-{連番2桁}`
- 派生テーブルID: `DB-{リソース}-{連番2桁}-{枝番}`（既存テーブルから派生する関連テーブルは新規採番しない）
- リソース区分: `AUTH`
- ID は廃止しても再利用しない（永久欠番）
- 新規追加時は `docs/db/_template.md` をコピーして作成する
- 追加後は `docs/db/_table_list.md` に記載する

---

## 必須セクション

| # | セクション | 内容 |
|---|---|---|
| 1 | タイトル（H1） | テーブル名（英語・snake_case） |
| 2 | テーブルID | `DB-XXX-YY` 形式 |
| 3 | テーブル定義 | カラム定義テーブル |
| 4 | 外部キー | FK がある場合のみ |
| 5 | インデックス | PK 以外のインデックスがある場合のみ |
| 6 | 備考 | 保存形式・制約・運用ルール等 |

---

## テーブル定義

```markdown
| カラム名（snake_case） | 型 | 必須 | 一意 | デフォルト | 説明 |
|---|---|---|---|---|---|
| id | uuid | ✓ | ✓ | auto | PK |
| user_id | uuid | ✓ | - | - | ユーザーID（FK制約なし・docs/db/_user.md 参照） |
| name | varchar(100) | - | - | - | 氏名 |
| created_at | timestamp | ✓ | - | now() | 作成日時 |
| updated_at | timestamp | ✓ | - | now() | 更新日時 |
| deleted_at | timestamp | - | - | - | 削除日時（論理削除） |
```

- 必須・一意は `✓` / `-` で表記する

### 型の選択肢

| 型 | 用途 |
|---|---|
| `uuid` | UUID（PK・FK） |
| `varchar(N)` | 最大 N 文字の文字列 |
| `text` | 文字数制限なしの文字列 |
| `integer` | 整数 |
| `boolean` | 真偽値 |
| `date` | 日付（時刻なし） |
| `timestamp` | 日時（タイムゾーンなし） |
| `decimal(M,N)` | 小数 |
| `{name} enum` | PostgreSQL Enum 型（→ `shared/constants/` の Enum 定数を参照） |

---

## 外部キー

```markdown
| カラム名 | 参照テーブル | 参照カラム | 削除時の動作 |
|---|---|---|---|
| user_id | users | id | cascade |
```

削除時の動作: `cascade`（連動削除） / `restrict`（親削除不可） / `set null`（FK を NULL に）

**`users.id` への外部キーはローカル開発環境の認証専用テーブルに限る**（上記の例は `refresh_tokens`（DB-AUTH-03）のケース）。業務テーブルからは張らない（→ ユーザー参照）。

---

## ユーザー参照

ユーザーの実体は環境によって異なる。ローカル開発環境はこのアプリの `users`（DB-AUTH-01）、本番環境は Gatekeeper（別アプリ）の DB がユーザーの実体となり、**本番環境ではこのアプリの `users` にレコードが登録されない**。ユーザーIDを持つテーブルは以下に従う（詳細: `docs/db/_user.md`）。

| 項目 | ルール |
|---|---|
| 型 | `uuid`（ローカルは `users.id`、本番は Gatekeeper が採番した `userId` が入る） |
| 外部キー | **張らない。** 本番では参照先レコードが自DBに存在せず、FK 制約があると INSERT が必ず失敗する |
| インデックス | FK は張らないが、検索・JOIN で使うため `user_id` には `index` を付与する |
| 「外部キー」セクション | 記載しない（FK 制約を張らないため） |
| テーブル定義の説明欄 | `FK → users.id` ではなく `ユーザーID（FK制約なし・docs/db/_user.md 参照）` と記載する |

例外は認証機能専用テーブル（現状は `refresh_tokens`（DB-AUTH-03）のみ）。

- 本番環境では自DBの `users` を JOIN してユーザー情報を取得できない。ユーザー自身の情報は認証コンテキスト（Gatekeeper Introspection 由来の値）から取得する
- 業務テーブルにメールアドレス等を非正規化して保持する場合、Gatekeeper 側で更新されても自動追従しない旨を備考に明記する
- 本番環境では Gatekeeper 側でユーザーが削除されても業務データの `user_id` は残存する（FK 制約が無いため）。解決先を失った `user_id` の扱いは各テーブルの備考に明記する

---

## インデックス

PK は記載不要。検索・JOIN で使うカラムや一意制約のみ記載する。

**原則として FK カラムには必ずインデックスを付与する。** PostgreSQL は FK に自動でインデックスを作成しないため、JOIN・削除時の参照チェックのパフォーマンスに影響する。

```markdown
| カラム名 | 種別 |
|---|---|
| email | unique |
| user_id | index |
```

---

## 命名規約

| 対象 | 規約 | 例 |
|---|---|---|
| テーブル名 | snake_case・複数形 | `user_profiles` |
| カラム名 | snake_case | `birth_date` |
| TypeScript 変数 | camelCase（Drizzle が自動変換） | `birthDate` |

---

## 論理削除

- 物理削除しない。`deleted_at` カラムで論理削除する
- クエリでは `isNull(table.deletedAt)` を WHERE に付けて削除済みを除外する
- 退会済みユーザーの参照については仕様書の備考に明記する

---

## 更新ルール

テーブルを追加・変更したら以下を同時に更新する:
1. `docs/db/_table_list.md`
2. `backend/src/db/schema/`（Drizzle スキーマ定義）
3. マイグレーションファイル（`npm run db:generate` で生成）
- スキーマ定義とマイグレーションファイルは同一コミットに含める
