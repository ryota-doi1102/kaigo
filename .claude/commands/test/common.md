# 共通処理 テスト規約

共通処理 まわりのテストコードを作成・変更する際に参照する規約。

詳細は `docs/rules/test/common.md` を参照。
共通ルール: `/common:test`（`docs/rules/common/test.md`）
仕様書規約: `/test-spec:common`

---

## 実行タイミング

```
/test:common COMMON-BE-01      # 該当 ID の全層を対象にする
```

---

## 層とモック境界

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| backend | `backend/src/{lib,middleware}/`・`shared/` | 最小限のモック | `docs/tests/common/backend/` | `backend/src/tests/common/` |
| frontend | `frontend/src/lib/`・`contexts/`・`components/{common,shadcn/custom}/` | 対象により `fetch` または依存をモック | `docs/tests/common/frontend/` | `frontend/src/tests/common/` |

---

## ファイル配置

- 仕様書: `docs/tests/common/backend/COMMON-BE-XX.md`・`docs/tests/common/frontend/COMMON-FE-XX.md`
- テストコード: `backend/src/tests/common/・frontend/src/tests/common/`
- テンプレート: 各層ディレクトリの `_template.md`
- 登録簿: `docs/tests/common/_test_list.md`

---

## TC 番号体系

層ごとに独立している。`/common:test` の「TC 番号体系」を参照。

---

## 注意事項

実装パターン・セットアップ例は `docs/rules/test/common.md` に層ごとに記載。
