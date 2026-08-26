# チェック — 規約・コマンド・テンプレートの整合性

規約（`docs/rules/`）・スラッシュコマンド（`.claude/commands/`）・テンプレート（`docs/**/_template.md`）の3者間に、矛盾・相違がないことを確認する。

同じルール（必須セクション・テーブル列・TC番号体系・登録簿パス等）が3か所に重複して存在するため、片方だけ更新すると drift する。本コマンドはその drift を検出し、**どれを正とすべきか＋修正差分案**を提示する（適用はしない）。

## 実行タイミング

```
/rules:check                 # 全体（全ドキュメント種別 × 3者）
/rules:check db              # DB 三つ組のみ（spec/db・test/db・関連コマンド・テンプレート・登録簿）
/rules:check api             # API 三つ組のみ
/rules:check screen          # 画面 三つ組のみ
/rules:check test            # テスト5分類のみ
/rules:check docs/rules/spec/api.md   # 特定の規約ファイル起点
```

引数なしは全体。リソース名（`db`/`api`/`screen`）または `docs/rules/...` パスでスコープを絞る。

---

## 対応表（比較の起点）

各行の「規約・コマンド・テンプレート・登録簿」が互いに矛盾しないことを確認する。

| ドキュメント種別 | 規約 (`docs/rules/`) | コマンド (`.claude/commands/`) | テンプレート (`docs/`) | 登録簿 |
|---|---|---|---|---|
| DB 仕様書 | spec/db.md | spec/db.md, review/db.md, coding/db.md | db/_template.md | db/_table_list.md |
| API 仕様書 | spec/api.md | spec/api.md, review/api.md, coding/api.md | api/_template.md | api/_api_list.md, api/openapi/ |
| 画面仕様書 | spec/screen.md | spec/screen.md, review/screen.md, coding/screen.md | screens/_template.md | screens/_screen_list.md |
| DB テスト | test-spec/db.md, common/test.md | test-spec/db.md, test/db.md, review/db-test.md | tests/db/{schema,repository}/_template.md | tests/db/_test_list.md |
| API テスト | test-spec/api.md, common/test.md | test-spec/api.md, test/api.md, review/api-test.md | tests/api/{route,service}/_template.md | tests/api/_test_list.md |
| 画面テスト | test-spec/screen.md, common/test.md | test-spec/screen.md, test/screen.md, review/screen-test.md | tests/screen/{logic,system}/_template.md | tests/screen/_test_list.md |
| 共通処理テスト | test-spec/common.md, common/test.md | test-spec/common.md, test/common.md, review/common-test.md | tests/common/{backend,frontend}/_template.md | tests/common/_test_list.md |
| シナリオテスト | test-spec/scenario.md, common/test.md | test-spec/scenario.md, test/scenario.md, review/scenario-test.md | tests/scenario/_template.md | tests/scenario/_test_list.md |
| 共通コーディング | common/{backend,typescript,validation,comment-logging}.md | 同名コマンド | — | — |

> **canonical（真実の源）の原則**：`docs/rules/**` を規約の唯一の真実source、`docs/rules/common/test.md` を TC 番号体系の唯一の真実sourceとする。コマンド・テンプレートはこれに従属し、相違があれば原則コマンド／テンプレート側を規約に合わせる。

---

## 観点 1: 規約 ↔ コマンドの整合性

参照: 上記対応表・`docs/rules/**`・`.claude/commands/**`

### チェック項目

- [ ] 各 `docs/rules/<x>.md` に対応コマンド（name-match）が存在するか。どのコマンドからも参照されない **orphan 規約**がないか
- [ ] コマンドが参照する `docs/rules/...` パスがすべて**実在**するか（dangling 参照なし）
- [ ] コマンドが規約の**抜粋を埋め込んでいる**場合、その内容（セクション名・ルール・数値・パス）が規約本体と矛盾しないか
- [ ] name-match コマンドが規約を参照（`詳細は … を参照` / `参照規約:`）せず **inline のみ**になっていないか（drift 源として警告）

---

## 観点 2: 規約 ↔ テンプレートの整合性

参照: `docs/rules/spec/*`・`docs/rules/test-spec/*` と対応する `docs/**/_template.md`

### チェック項目

- [ ] 規約が定める**必須セクション**が、テンプレートに過不足なく存在するか
- [ ] **テーブル列**が一致するか（DB テーブル定義 `カラム名｜型｜必須｜一意｜デフォルト｜説明`、処理フロー列、項目一覧列 等）
- [ ] **TC番号体系**（範囲区分）が規約とテンプレートで一致するか
- [ ] 規約がテンプレを二重掲載している場合（例: `test-spec/db.md` の埋め込み雛形）、その埋め込みと `_template.md` 実体が一致するか
- [ ] テンプレートの例パスが実際の配置（リソースサブディレクトリ `AUTH/` 等）を反映しているか

---

## 観点 3: コマンド ↔ テンプレートの整合性

参照: テンプレートを参照するコマンド（`test-spec/api.md`・`test-spec/screen.md` 等）

### チェック項目

- [ ] コマンドが参照する `_template.md` パスが**実在**するか
- [ ] コマンドが述べるセクション/番号体系がテンプレートと矛盾しないか
- [ ] 実在するテンプレート（例: `db/_template.md`・`api/_template.md`・`screens/_template.md`）を、対応コマンドが参照すべきなのに参照していない漏れがないか

---

## 観点 4: パス・登録簿・番号の横断整合

### チェック項目

- [ ] 3者が言及する**ファイル/ディレクトリ名が統一**されているか
  - 登録簿: `_table_list.md` / `_api_list.md` / `_screen_list.md` / `_test_list.md`（`table_list.md`・`api-list.md` 等の揺れがないか）
  - openapi: ディレクトリ `docs/api/openapi/` か 単一 `openapi.yaml` か
  - テスト配置: `docs/tests/screen/logic/` か `docs/tests/frontend/` か
  - リソースサブディレクトリ `AUTH/` の有無
- [ ] 参照される登録簿・テンプレート・openapi パスが**実在**するか
- [ ] **TC番号体系の一元性**: `docs/rules/common/test.md` を authoritative とし、各 test-spec 規約・テンプレートの範囲定義が一致するか（例: API ボディ範囲が `300〜399` か `300〜599` か、エラー節 TC 番号の一致）

---

## 出力形式

```
## 観点 1: 規約 ↔ コマンドの整合性

| 確認項目 | 結果 | 詳細 |
|---|---|---|
| orphan 規約 | ❌ | `common/typescript.md` がどのコマンドからも未参照 |
| dangling 参照 | ✅ | - |

## 観点 2〜4 ...

## まとめ

- ❌ N 件の問題あり → 修正が必要
- ⚠️ N 件の警告 → 確認を推奨
- ✅ すべて問題なし

## 修正提案
（下記フォーマットで相違ごとに）
```

## 修正提案の書き方

検出した相違ごとに、以下を提示する（**適用はしない**。ユーザー承認後に別途実施）。

| # | 相違内容 | canonical（正とする側） | 修正対象 | 差分案 |
|---|---|---|---|---|
| 1 | 例: ボディ範囲が規約 `300〜599`／テンプレ `300〜399` | `common/test.md`（`300〜399`） | `docs/rules/test-spec/api.md` | 該当行を `300〜399` に修正 |

- **canonical 判定の原則**: 規約 (`docs/rules/**`) を真実source、TC 番号は `common/test.md` を真実source。コマンド・テンプレートを規約に合わせる方向で提案する。
- 差分案は「対象ファイル・該当箇所・変更前後」を具体的に示す。

凡例: `✅` 問題なし / `⚠️` 要確認 / `❌` 問題あり / `-` 対象外

---

## チェック後のプラン移行

観点1〜4のチェックとまとめ・修正提案テーブルを提示した後、**まとめが `✅ すべて問題なし` でない場合（❌ または ⚠️ が1件以上ある場合）は、チャット上で承認を待たずに、続けて自動的に `EnterPlanMode` でプランモードへ移行する。**

- プランの内容は「修正提案」テーブルをそのまま実装計画に変換したもの: # ごとに対象ファイル・該当箇所・変更前後（差分案）をステップとして明記する
- 相違が canonical 側の判断を要する場合（規約自体が実態と食い違っている等）は、その判断根拠もプランに含める
- プラン作成後は `ExitPlanMode` を呼び、ユーザーの承認を得る。承認後にプラン通り Edit を実行する
- 「修正して」「適用して」等のチャット上の一言をトリガーに直接編集を始める運用はしない。承認は Plan UI 上で得ることを既定の流れとする
- まとめが `✅ すべて問題なし` の場合はプランモードに入らず、チェック結果の提示のみで終了する
