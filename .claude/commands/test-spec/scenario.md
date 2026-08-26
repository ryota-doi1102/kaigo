# シナリオ テスト仕様書規約

シナリオ まわりのテスト仕様書を作成・変更する際に参照する規約。

詳細は `docs/rules/test-spec/scenario.md` を参照。
共通ルール: `/common:test`（TC 番号体系の唯一の真実source）
実装規約: `/test:scenario`

---

## 実行タイミング

```
/test-spec:scenario SCENARIO-01      # 該当 ID の全層の仕様書を対象にする
```

---

## ファイル配置

- 仕様書・テンプレート・登録簿の配置は `docs/rules/test-spec/scenario.md` を参照
- 新規作成時は `docs/tests/scenario/_template.md` をコピーする（シナリオは層を持たない）
- 追加後は `docs/tests/scenario/_test_list.md` に登録する

---

## TC 番号体系

`/common:test` の「scenario」を参照。
