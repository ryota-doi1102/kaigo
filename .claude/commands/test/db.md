# DB テスト規約

DB まわりのテストコードを作成・変更する際に参照する規約。

詳細は `docs/rules/test/db.md` を参照。
共通ルール: `/common:test`（`docs/rules/common/test.md`）
仕様書規約: `/test-spec:db`

---

## 実行タイミング

```
/test:db DB-AUTH-01      # 該当 ID の全層を対象にする
```

---

## 層とモック境界

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| スキーマ | `backend/src/db/schema/` | 実 DB に接続しない | `docs/tests/db/schema/` | `backend/src/tests/db/schema/` |
| リポジトリ | `backend/src/repositories/` | モックなし（実 DB） | `docs/tests/db/repository/` | `backend/src/tests/db/repository/` |

---

## ファイル配置

- 仕様書: `docs/tests/db/{schema,repository}/{リソース}/DB-XXX-YY.md`
- テストコード: `backend/src/tests/db/{schema,repository}/`
- テンプレート: 各層ディレクトリの `_template.md`
- 登録簿: `docs/tests/db/_test_list.md`

---

## TC 番号体系

層ごとに独立している。`/common:test` の「TC 番号体系」を参照。

---

## 注意事項

実装パターン・セットアップ例は `docs/rules/test/db.md` に層ごとに記載。
