# コミット — シナリオテスト

シナリオテスト仕様書・E2E テストコード関連の変更をコミットする。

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
# TypeScript 型チェック（ルートで実行）
npm run e2e:check

# E2E テスト実行（frontend・backend・DB をすべて起動した状態で実行する）
npm run e2e

# スペルチェック（ルートで実行）
npm run spellcheck
```

エラーがあれば修正してから再チェックする。シナリオテストはモックを使わないため、全層が起動していないと失敗する（→ `/test:scenario`）。

---

### 3. コミット計画の立案

変更ファイルを意味の単位でグループ化する。

#### グループ化の基準

- **種別単位**: テストコード / テスト仕様書は別コミットにする
- **フロー単位**: 同じ SCENARIO ID に関する変更はまとめる
- Page Object（`e2e/pages/`）・フィクスチャ（`e2e/fixtures/`）は、それを使うスペックと同一コミットにまとめる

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
コミット 1: test: サインアップからサインインまでのシナリオテストを追加
  - e2e/specs/SCENARIO-01.spec.ts
  - e2e/pages/SignInPage.ts
  - e2e/pages/SignUpPage.ts
  - e2e/fixtures/user.ts

コミット 2: docs: シナリオテスト仕様書を追加
  - docs/tests/scenario/SCENARIO-01.md
  - docs/tests/scenario/_test_list.md
```

計画をユーザーに提示し、確認または修正を得てから次に進む。

---

### 4. コミット実行

計画に従って1コミットずつ実行する。

```bash
git add <ファイルパス>...
git commit -m "<メッセージ>"
```
