# コミット — 画面

フロントエンド（画面・コンポーネント・フック）関連の変更をコミットする。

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
cd frontend && npx tsc --noEmit

# Lint（エラーは npm run format で自動修正を試みる）
cd frontend && npm run lint

# スペルチェック（ルートで実行）
npm run spellcheck
```

エラーがあれば修正してから再チェックする。

未知の単語がある場合：
- 技術用語・ライブラリ名 → `.cspell/cspell.json` の `words` に追加
- 個人名・データ起因の固有名詞 → `.cspell/words.txt` に追加

デバッグコードの確認（`git diff` を目視確認）：`console.log` / `debugger` が残っていればユーザーに確認する。

---

### 3. コミット計画の立案

変更ファイルを意味の単位でグループ化する。

#### グループ化の基準

- **種別単位**: 実装 / テスト / ドキュメントは別コミットにする
- **機能単位**: 同じ画面に関する変更はまとめる

#### prefix 一覧

| prefix | 用途 |
|---|---|
| `feat` | 新しい画面・機能の追加 |
| `fix` | バグ修正 |
| `refactor` | リファクタリング |
| `style` | 動作に影響しない変更（フォーマット等） |
| `test` | テストの追加・修正 |
| `docs` | 画面仕様書のみの変更 |

#### コミットメッセージのフォーマット

```
<prefix>: <変更内容の要約（日本語・1行）>
```

#### 計画の提示例

```
コミット 1: feat: サインイン画面を追加
  - frontend/src/pages/auth/SignIn/SignInPage.tsx
  - frontend/src/pages/auth/SignIn/useSignIn.ts

コミット 2: docs: 画面仕様書を追加
  - docs/screens/AUTH/SCR-AUTH-01.md
```

計画をユーザーに提示し、確認または修正を得てから次に進む。

---

### 4. コミット実行

計画に従って1コミットずつ実行する。

```bash
git add <ファイルパス>...
git commit -m "<メッセージ>"
```
