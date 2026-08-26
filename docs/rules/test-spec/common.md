# 共通処理 テスト仕様書規約

共通処理 まわりのテスト仕様書を作成・変更する際に参照する規約。

- 実装規約: `docs/rules/test/common.md`
- 共通ルール: `docs/rules/common/test.md`（TC 番号体系の唯一の真実source）

**ID は層ごとに `COMMON-BE-{連番2桁}`（backend）／`COMMON-FE-{連番2桁}`（frontend）で新規採番する**（他分類と異なり対応する実体 ID を持たないため）。廃止しても再利用しない。**層ごとに独立した連番**とし、ID 単体でどちらの層かが判別できるようにする。

---

## ファイル命名・配置

```
docs/tests/common/backend/COMMON-BE-{連番2桁}.md
docs/tests/common/frontend/COMMON-FE-{連番2桁}.md
```

- 各層のディレクトリの `_template.md` をコピーして作成する
- 追加後は `docs/tests/common/_test_list.md` の該当層の節（`## backend` / `## frontend`）に登録する
- ID 形式: backend は `COMMON-BE-{連番2桁}`、frontend は `COMMON-FE-{連番2桁}`

---

## 必須セクション

| # | セクション | 内容 |
|---|---|---|
| 1 | タイトル | `# テスト仕様書 - {ID} {名称}` |
| 2 | 対象 | 層ごとに定める見出しと項目（下表） |
| 3 | テストケース一覧 | TC 番号体系のセクションごとにテーブルを設ける |

| 層 | 見出し | 記載する項目 |
|---|---|---|
| backend | `## 対象モジュール` | ID / 対象 / 種別 / ファイル / 利用箇所数 |
| frontend | `## 対象モジュール` | ID / 対象 / 種別 / ファイル / 利用箇所数 |

---

## TC 番号体系

層ごとに独立している。`docs/rules/common/test.md` の「TC 番号体系」を参照。

該当が無い区分の扱いは `docs/rules/common/test.md` の「存在しないセクション」を参照。

---

## 更新ルール

- TC を追加・変更したらテストコードも同時に更新する
- 対象の実装を変更したら、対応する層の仕様書とテストコードを同時に更新する
- 層を新たに作成したら `docs/tests/common/_test_list.md` の該当層の節に追記する
