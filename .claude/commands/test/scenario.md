# シナリオテスト規約

複数画面をまたぐ業務フロー のテストを作成・変更する際に参照する規約。

詳細は `docs/rules/test/scenario.md` を参照。
共通ルール: `/common:test`（`docs/rules/common/test.md`）

---

## 基本情報

| 項目 | 内容 |
|---|---|
| 対象 | 複数画面をまたぐ業務フロー |
| モック境界 | モックなし（全層起動） |
| 仕様書 | `docs/tests/scenario/SCENARIO-{連番2桁}.md` |
| テストコード | `e2e/specs/` |
| テンプレート | `docs/tests/scenario/_template.md` |
| 登録簿 | `docs/tests/scenario/_test_list.md` |

---

## TC 番号体系

`docs/rules/common/test.md` の「TC 番号体系」を参照。

---

## 注意事項

詳細な実装パターン・セットアップ例は `docs/rules/test/scenario.md` に記載。
