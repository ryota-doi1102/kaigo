# レビュー — 共通処理 テスト

共通処理 テスト仕様書・テストコードを、対象実装との整合性も含めて以下の4つの観点でレビューする（実装とテストがズレていては意味がないため、テスト対象の実体も参照する）。

**引数に ID を渡すと、該当する全層（backend / frontend）を対象にする。**

新規追加時は該当層ディレクトリ（`docs/tests/common/{backend,frontend}/`）の `_template.md` をコピーして作成されているか確認する。

## 実行タイミング

```
/review:common-test COMMON-BE-01
/review:common-test docs/tests/common/{backend,frontend}/
/review:common-test backend/src/tests/common/・frontend/src/tests/common/
```

---

## 観点 1: ドキュメントの不備チェック

参照規約: `/test-spec:common`（`docs/rules/test-spec/common.md`）・`/common:test`

### チェック項目

- [ ] 必須セクションがすべて揃っているか（タイトル・対象・テストケース一覧）
- [ ] ID が対応する仕様書の ID と一致しているか
- [ ] 層ごとに正しいディレクトリへ配置されているか（`docs/tests/common/{backend,frontend}/`）
- [ ] TC 番号体系が層の定義どおりか（`/common:test` の「TC 番号体系」）
- [ ] TC 番号の重複・抜けがないか
- [ ] 該当が無い区分のセクションを設けていないか
- [ ] `docs/tests/common/_test_list.md` の該当層の節（`## backend` / `## frontend`）に登録されているか

---

## 観点 2: 実装の不備チェック

参照規約: `/test:common`・`/common:test`

### チェック項目

- [ ] 配置先が `backend/src/tests/common/・frontend/src/tests/common/` になっているか
- [ ] **モック境界が層の定義どおりか** — **ロガーをモックしていないか**（共通処理では対象そのもの）。API クライアントは `fetch` を `vi.stubGlobal` でモックし `afterEach` で `unstubAllGlobals` しているか
- [ ] 各 TC が AAA パターン（Arrange / Act / Assert）に沿っているか
- [ ] `describe` / `it` / `expect` / `vi` を `vitest` からインポートしているか
- [ ] **モック共通ルール**: `vi.mock()` をファイル先頭で宣言し、`beforeEach` で `vi.clearAllMocks()` とデフォルト戻り値をリセットしているか（`/common:test` の「モック」）
- [ ] **モック共通ルール**: 成功時は `mockResolvedValue(...)`、単発のエラーは `mockRejectedValueOnce(...)` を使い分けているか（`/common:test` の「モック」）
- [ ] `it()` の説明文が `TC-XXX:` で始まり、日本語で書かれているか（`/common:test` の「TC 番号」）
- [ ] `describe` が **対象 → TC 区分 → フィールド** の順で、ネストが最大3段までに収まっているか（`/common:test` の「describe によるグループ化」）
- [ ] TC 番号が仕様書と 1:1 で対応しているか

---

## 観点 3: 整合性チェック

| 対象 | パス |
|---|---|
| テスト仕様書 | `docs/tests/common/{backend,frontend}/` |
| テストコード | `backend/src/tests/common/・frontend/src/tests/common/` |
| 実装 | `backend の lib・middleware・shared・frontend の lib・contexts・components` |

### チェック項目

**テスト仕様書とテストコードの整合性**

- [ ] 仕様書の TC 番号・テスト内容がテストコードと一致しているか
- [ ] 期待するテスト結果が一致しているか
- [ ] テストコードにある TC が仕様書に記載されているか（逆もチェック）

**テストと実装の整合性**

- [ ] テストが前提としている関数シグネチャ・戻り値の型が実装と一致しているか
- [ ] 実装側の変更にもかかわらずテストが古い挙動のままになっていないか
- [ ] **モックが実装と乖離していないか**（モックが返す値の形が実装の戻り値と一致しているか）

**層をまたいだ整合性**

- [ ] 同じ ID の他層の仕様書と担当範囲が重複していないか（`/common:test` の「担当範囲の境界」）
- [ ] 他層でモックしている部分が、対応する層で実際に検証されているか

---

## 観点 4: 影響範囲・反映漏れチェック

- [ ] `docs/tests/common/{backend,frontend}/`（テスト仕様書）
- [ ] `backend/src/tests/common/・frontend/src/tests/common/`（テストコード）
- [ ] `docs/tests/common/_test_list.md`（登録簿・該当層の節）
- [ ] 実装（`backend の lib・middleware・shared・frontend の lib・contexts・components`）を変更した場合 → 対応する層の TC も更新しているか

---

## 出力形式

```
## 観点 1: ドキュメントの不備チェック

| 確認項目 | 結果 | 詳細 |
|---|---|---|
| TC 番号体系 | ✅ | - |
| 一覧ファイル登録 | ❌ | `_test_list.md` に未記載 |

## 観点 2〜4 ...

## まとめ

- ❌ N 件の問題あり → 修正が必要
- ⚠️ N 件の警告 → 確認を推奨
- ✅ すべて問題なし
```

凡例: `✅` 問題なし / `⚠️` 要確認 / `❌` 問題あり / `-` 対象外

---

## レビュー後のプラン移行

観点1〜4のチェックとまとめを提示した後、**まとめが `✅ すべて問題なし` でない場合（❌ または ⚠️ が1件以上ある場合）は、チャット上で承認を待たずに、続けて自動的に `EnterPlanMode` でプランモードへ移行する。**

- プランの内容は検出した指摘事項ごとに、対象ファイル・該当箇所・修正方針をステップとして明記する
- プラン作成後は `ExitPlanMode` を呼び、ユーザーの承認を得る。承認後にプラン通り Edit を実行する
- 「修正して」「直して」等のチャット上の一言をトリガーに直接編集を始める運用はしない。承認は Plan UI 上で得ることを既定の流れとする
- まとめが `✅ すべて問題なし` の場合はプランモードに入らず、レビュー結果の提示のみで終了する
