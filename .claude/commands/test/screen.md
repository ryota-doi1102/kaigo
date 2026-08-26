# 画面 テスト規約

画面 まわりのテストコードを作成・変更する際に参照する規約。

詳細は `docs/rules/test/screen.md` を参照。
共通ルール: `/common:test`（`docs/rules/common/test.md`）
仕様書規約: `/test-spec:screen`

---

## 実行タイミング

```
/test:screen SCR-AUTH-01      # 該当 ID の全層を対象にする
```

---

## 層とモック境界

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| ロジック | `frontend/src/pages/*/use*.ts`・Zod スキーマ | API クライアントをモック | `docs/tests/screen/logic/` | `frontend/src/tests/screen/logic/` |
| システム | `frontend/src/pages/*/index.tsx` | API クライアントをモック（DOM を検証） | `docs/tests/screen/system/` | `frontend/src/tests/screen/system/` |

---

## ファイル配置

- 仕様書: `docs/tests/screen/{logic,system}/{リソース}/SCR-XXX-YY.md`
- テストコード: `frontend/src/tests/screen/{logic,system}/`
- テンプレート: 各層ディレクトリの `_template.md`
- 登録簿: `docs/tests/screen/_test_list.md`

---

## TC 番号体系

層ごとに独立している。`/common:test` の「TC 番号体系」を参照。

---

## 注意事項

実装パターン・セットアップ例は `docs/rules/test/screen.md` に層ごとに記載。
