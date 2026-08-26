# API テスト規約

API まわりのテストコードを作成・変更する際に参照する規約。

詳細は `docs/rules/test/api.md` を参照。
共通ルール: `/common:test`（`docs/rules/common/test.md`）
仕様書規約: `/test-spec:api`

---

## 実行タイミング

```
/test:api API-AUTH-03      # 該当 ID の全層を対象にする
```

---

## 層とモック境界

| 層 | 対象の実装 | モック境界 | 仕様書 | テストコード |
|---|---|---|---|---|
| ルート | `backend/src/routes/` | service をモック | `docs/tests/api/route/` | `backend/src/tests/api/route/` |
| サービス | `backend/src/services/` | repository をモック | `docs/tests/api/service/` | `backend/src/tests/api/service/` |

---

## ファイル配置

- 仕様書: `docs/tests/api/{route,service}/{リソース}/API-XXX-YY.md`
- テストコード: `backend/src/tests/api/{route,service}/`
- テンプレート: 各層ディレクトリの `_template.md`
- 登録簿: `docs/tests/api/_test_list.md`

---

## TC 番号体系

層ごとに独立している。`/common:test` の「TC 番号体系」を参照。

---

## 注意事項

実装パターン・セットアップ例は `docs/rules/test/api.md` に層ごとに記載。
