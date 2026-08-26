# テスト 共通ルール

すべてのテストに共通するルール。分類・層・ID 体系・TC 番号体系の**唯一の真実source**。

詳細は `docs/rules/common/test.md` を参照。

---

## 基本方針

- すべてのテストはテスト仕様書をもとに作成する
- テスト仕様書は `docs/tests/` で管理する
- 仕様書に存在しない TC はテストコードに実装しない
- テストコードを変更した場合は仕様書も同時に更新する

---

## テスト分類

テストは**実装の区分**で5つに分かれ、各分類の中を**層**で分ける。

| 分類 | 層 | ID | 実装規約 | 仕様書規約 | レビュー |
|---|---|---|---|---|---|
| **db** | スキーマ / リポジトリ | `DB-{リソース}-{連番2桁}` | `/test:db` | `/test-spec:db` | `/review:db-test` |
| **api** | ルート / サービス | `API-{リソース}-{連番2桁}` | `/test:api` | `/test-spec:api` | `/review:api-test` |
| **screen** | ロジック / システム | `SCR-{リソース}-{連番2桁}` | `/test:screen` | `/test-spec:screen` | `/review:screen-test` |
| **common** | backend / frontend | `COMMON-BE-{連番2桁}` / `COMMON-FE-{連番2桁}` | `/test:common` | `/test-spec:common` | `/review:common-test` |
| **scenario** | —（層なし） | `SCENARIO-{連番2桁}` | `/test:scenario` | `/test-spec:scenario` | `/review:scenario-test` |

**ID は対応する仕様書の ID を流用する。** 同じ ID で分類内の全層を引けるため、`/test:db DB-AUTH-01` のように **ID ひとつで実装もレビューも実行できる**。common だけは対応する実体 ID を持たないため独自採番する。

---

## 層とモック境界

**どこまでを実物で動かし、どこからをモックに置き換えるかは層が決める。**

| 分類 | 層 | 対象の実装 | モック境界 |
|---|---|---|---|
| db | スキーマ | `backend/src/db/schema/` | 実 DB に接続しない（メタデータ検証） |
| db | リポジトリ | `backend/src/repositories/` | **モックなし（実 DB）** |
| api | ルート | `backend/src/routes/` | service をモック |
| api | サービス | `backend/src/services/` | repository をモック |
| screen | ロジック | `frontend/src/pages/*/use*.ts`・Zod スキーマ | API クライアントをモック |
| screen | システム | `frontend/src/pages/*/index.tsx` | API クライアントをモック（DOM を検証） |
| common | backend | `backend/src/{lib,middleware}/`・`shared/` | 最小限のモック |
| common | frontend | `frontend/src/lib/`・`hooks/`・`contexts/`・`components/{common,shadcn/custom}/` | 対象により `fetch` または依存をモック |
| scenario | — | 全層 | **モックなし（全層起動）** |

「外部依存は必ずモックする」という一律のルールは無い。**db リポジトリ層は実 DB に接続し、scenario はモックを一切使わない。**

---

## ディレクトリ構成

```
docs/tests/{db,api,screen,common}/     _test_list.md ＋ 層ごとのディレクトリ
docs/tests/scenario/                   _test_list.md ＋ _template.md

backend/src/tests/{db/{schema,repository}, api/{route,service}, common}/
frontend/src/tests/{screen/{logic,system}, common}/
e2e/specs/
```

リソース区分を持つ分類（db・api・screen）は層の下に `{リソース}/` を設ける。ファイル名は仕様書の ID と同名に `.test.ts`（`.test.tsx` / `.spec.ts`）を付ける。

---

## TC 番号体系

**番号帯は層ごとに独立している。** 範囲区分の定義は `docs/rules/common/test.md` の「TC 番号体系」を参照（ここには転記しない）。

該当が無い区分の扱いも同ファイルの「存在しないセクション」を参照する。

---

## テストコードの共通ルール

- `it()` の説明文の先頭に `TC-XXX:` を付け、説明は日本語で書く
- `describe` は **対象 → TC 区分 → フィールド** の順にグループ化し、ネストは最大3段
- 各 TC は AAA パターン（Arrange / Act / Assert）に沿う
- 最小有効データは定数化する（API ルート層は `MIN_BODY`、フォームは `VALID_DATA`）
- `vi.mock()` はファイル先頭で宣言し、`beforeEach` で `vi.clearAllMocks()` とデフォルト戻り値をリセットする
- 成功時は `mockResolvedValue(...)`、単発のエラーは `mockRejectedValueOnce(...)`

書き方の詳細・コード例は `docs/rules/common/test.md` の「テストコードの共通ルール」に記載。

---

## テスト実行

| 対象 | コマンド |
|---|---|
| backend（watch） | `npm run test --workspace=backend` |
| backend（1回・CI用） | `npm run test:run --workspace=backend` |
| frontend | `npm run test:run --workspace=frontend` |
| scenario（Playwright） | `npm run e2e` |

db リポジトリ層は実 DB に接続するため、テスト用 DB `app_db_test` が必要。作成手順は `docs/rules/test/db.md` の「テスト用 DB」を参照。

---

## 関連規約

| 規約 | コマンド |
|---|---|
| db テスト実装 | `/test:db` |
| api テスト実装 | `/test:api` |
| screen テスト実装 | `/test:screen` |
| common テスト実装 | `/test:common` |
| scenario テスト実装 | `/test:scenario` |
