# コミット — DB

DB スキーマ・マイグレーション関連の変更をコミットする。

---

## 手順

### 1. 変更の全体確認

```bash
git status
git diff
```

ステージ済み・未ステージ両方の変更を把握する。未ステージの変更があればユーザーに確認し、含める場合はステージしてから次に進む。変更がなければ終了する。

---

### 2. コミット前チェック

```bash
# TypeScript 型チェック
cd backend && npx tsc --noEmit

# スペルチェック（ルートで実行）
npm run spellcheck
```

エラーがあれば修正してから再チェックする。

**マイグレーションファイルの確認**：
- `backend/src/db/schema/` を変更した場合は `npm run db:generate` でマイグレーションファイルを生成しているか確認する
- Drizzle スキーマとマイグレーションファイルは必ず同一コミットに含める

---

### 3. コミット計画の立案

変更ファイルを意味の単位でグループ化する。

#### グループ化の基準

- **種別単位**: DB スキーマ変更 / ドキュメントは別コミットにする
- **連動ルール**: DB スキーマ変更とマイグレーションファイルは必ず同一コミット

#### prefix 一覧

| prefix | 用途 |
|---|---|
| `db` | DB スキーマ変更・マイグレーション |
| `docs` | DB 仕様書のみの変更 |
| `chore` | DB 設定ファイルの変更 |

#### コミットメッセージのフォーマット

```
<prefix>: <変更内容の要約（日本語・1行）>
```

#### 計画の提示例

```
コミット 1: db: トークンテーブルに失効日時カラムを追加
  - backend/src/db/schema/DB-AUTH-02.ts
  - backend/src/db/schema/DB-AUTH-03.ts
  - backend/src/db/schema/DB-AUTH-04.ts
  - backend/drizzle/<マイグレーションファイル>

コミット 2: docs: DBテーブル仕様書を更新
  - docs/db/AUTH/DB-AUTH-02.md
  - docs/db/AUTH/DB-AUTH-03.md
  - docs/db/AUTH/DB-AUTH-04.md
```

計画をユーザーに提示し、確認または修正を得てから次に進む。

---

### 4. コミット実行

計画に従って1コミットずつ実行する。

```bash
git add <ファイルパス>...
git commit -m "<メッセージ>"
```
