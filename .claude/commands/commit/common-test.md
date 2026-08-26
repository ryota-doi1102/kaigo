# コミット — 共通処理テスト

共通処理テスト仕様書・共通処理テストコード関連の変更をコミットする。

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

共通処理テストは backend / frontend の両層にまたがるため、変更した層の両方を確認する。

```bash
# TypeScript 型チェック
cd backend && npx tsc --noEmit
cd frontend && npx tsc --noEmit

# テスト実行（変更したテストが通るか確認）
cd backend && npm run test:run
cd frontend && npm run test:run

# スペルチェック（ルートで実行）
npm run spellcheck
```

エラーがあれば修正してから再チェックする。

---

### 3. コミット計画の立案

変更ファイルを意味の単位でグループ化する。

#### グループ化の基準

- **種別単位**: テストコード / テスト仕様書は別コミットにする
- **層単位**: backend（`backend/src/tests/common/`）と frontend（`frontend/src/tests/common/`）は別コミットにする
- **機能単位**: 同じ COMMON ID に関するテストはまとめる

#### prefix 一覧

| prefix | 用途 |
|---|---|
| `test` | テストコードの追加・修正 |
| `docs` | テスト仕様書のみの変更 |

#### コミットメッセージのフォーマット

```
<prefix>: <変更内容の要約（日本語・1行）>
```

#### 計画の提示例

```
コミット 1: test: backend共通処理のロガーテストを追加
  - backend/src/tests/common/COMMON-BE-01.test.ts
  - backend/src/tests/common/COMMON-BE-02.test.ts

コミット 2: test: frontend共通処理のAPIクライアントテストを追加
  - frontend/src/tests/common/COMMON-FE-01.test.ts

コミット 3: docs: 共通処理テスト仕様書を追加
  - docs/tests/common/backend/COMMON-BE-01.md
  - docs/tests/common/backend/COMMON-BE-02.md
  - docs/tests/common/frontend/COMMON-FE-01.md
  - docs/tests/common/_test_list.md
```

計画をユーザーに提示し、確認または修正を得てから次に進む。

---

### 4. コミット実行

計画に従って1コミットずつ実行する。

```bash
git add <ファイルパス>...
git commit -m "<メッセージ>"
```
