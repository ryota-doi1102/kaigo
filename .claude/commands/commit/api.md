# コミット — API

API 関連の変更（route / service / schema ）をコミットする。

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

# テスト
cd backend && npm run test:run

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
- **機能単位**: 同じ API に関する変更はまとめる

#### prefix 一覧

| prefix | 用途 |
|---|---|
| `feat` | 新しい API の追加 |
| `fix` | API のバグ修正 |
| `refactor` | リファクタリング |
| `test` | テストの追加・修正 |
| `docs` | 仕様書のみの変更 |

#### コミットメッセージのフォーマット

```
<prefix>: <変更内容の要約（日本語・1行）>
```

#### 計画の提示例

```
コミット 1: feat: サインインAPIに最終ログイン日時の記録を追加
  - shared/schemas/auth.ts
  - backend/src/services/authService/API-AUTH-03.ts

コミット 2: test: サインインAPIのテストを更新
  - backend/src/tests/api/route/API-AUTH-03.test.ts

コミット 3: docs: API仕様書・テスト仕様書を更新
  - docs/api/AUTH/API-AUTH-03.md
  - docs/tests/api/route/AUTH/API-AUTH-03.md
```

計画をユーザーに提示し、確認または修正を得てから次に進む。

---

### 4. コミット実行

計画に従って1コミットずつ実行する。

```bash
git add <ファイルパス>...
git commit -m "<メッセージ>"
```
