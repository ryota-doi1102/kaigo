# DB テスト仕様書規約

DB まわりのテスト仕様書を作成・変更する際に参照する規約。

詳細は `docs/rules/test-spec/db.md` を参照。
共通ルール: `/common:test`（TC 番号体系の唯一の真実source）
実装規約: `/test:db`

---

## 実行タイミング

```
/test-spec:db DB-AUTH-01      # 該当 ID の全層の仕様書を対象にする
```

---

## ファイル配置

- 仕様書・テンプレート・登録簿の配置は `docs/rules/test-spec/db.md` を参照
- 新規作成時は該当層ディレクトリの `_template.md` をコピーする
- 追加後は `docs/tests/db/_test_list.md` に登録し、該当層の列を ✅ にする

---

## TC 番号体系

層ごとに独立している。`/common:test` の「TC 番号体系」を参照。
