# テスト 共通ルール

## 概要

このドキュメントはすべてのテストに共通するルールを定める。
各分類の詳細は個別の規約ファイルを参照すること。

## 基本方針

- すべてのテストはテスト仕様書をもとに作成する
- テスト仕様書は `docs/tests/` で管理する
- 仕様書に存在しない TC はテストコードに実装しない
- テストコードを変更した場合は仕様書も同時に更新する

---

## テスト分類

テストは**実装の区分**で5つに分かれ、各分類の中を**層**で分ける。

| 分類 | 層 | ID | 詳細規約 | コマンド |
|---|---|---|---|---|
| **db** | スキーマ / リポジトリ | `DB-{リソース}-{連番2桁}` | `test/db.md` | `/test:db`・`/review:db-test` |
| **api** | ルート / サービス | `API-{リソース}-{連番2桁}` | `test/api.md` | `/test:api`・`/review:api-test` |
| **screen** | ロジック / システム | `SCR-{リソース}-{連番2桁}` | `test/screen.md` | `/test:screen`・`/review:screen-test` |
| **common** | backend / frontend | `COMMON-BE-{連番2桁}` / `COMMON-FE-{連番2桁}` | `test/common.md` | `/test:common`・`/review:common-test` |
| **scenario** | —（層なし） | `SCENARIO-{連番2桁}` | `test/scenario.md` | `/test:scenario`・`/review:scenario-test` |

**ID は対応する仕様書の ID を流用する。** db は DB 仕様書のテーブル ID、api は API 仕様書の API ID、screen は画面仕様書の画面 ID。同じ ID で分類内の全層を引けるため、`/test:db DB-AUTH-01` のように**ID ひとつで実装もレビューも実行できる**。

common だけは対応する実体 ID を持たないため独自採番する。

### 層とモック境界

**各層の定義には「モック境界」を含める。** どこまでを実物で動かし、どこからをモックに置き換えるかを層が決めるため、これが曖昧だと同じ層の中で方針が割れる。

| 分類 | 層 | 対象の実装 | モック境界 |
|---|---|---|---|
| db | スキーマ | `backend/src/db/schema/` | 実 DB に接続しない（メタデータ検証） |
| db | リポジトリ | `backend/src/repositories/` | モックなし（実 DB） |
| api | ルート | `backend/src/routes/` | service をモック |
| api | サービス | `backend/src/services/` | repository をモック |
| screen | ロジック | `frontend/src/pages/*/use*.ts`・Zod スキーマ | API クライアントをモック |
| screen | システム | `frontend/src/pages/*/index.tsx` | API クライアントをモック（DOM を検証） |
| common | backend | `backend/src/{lib,middleware}/`・`shared/` | 最小限のモック |
| common | frontend | `frontend/src/lib/`・`hooks/`・`contexts/`・`components/{common,shadcn/custom}/` | 対象により `fetch` または依存をモック |
| scenario | — | 全層 | モックなし（全層起動） |

---

## 担当範囲の境界

分類・層の間で対象が重複しないよう、以下の規則で振り分ける。

| 対象 | 担当 |
|---|---|
| `backend/src/db/schema/**` | db / スキーマ |
| `backend/src/repositories/**` | db / リポジトリ |
| `backend/src/routes/**` | api / ルート |
| `backend/src/services/**` | api / サービス |
| `backend/src/{lib,middleware}/**`・`shared/**` | common / backend |
| `frontend/src/pages/*/use*.ts`・Zod スキーマ | screen / ロジック |
| `frontend/src/pages/*/index.tsx`（画面本体） | screen / システム |
| `frontend/src/lib/**`・`hooks/**`・`contexts/**`・`components/common/**`・`components/shadcn/custom/**`・`routes.tsx` | common / frontend |
| `frontend/src/components/shadcn/original/**` | 対象外（生成物のため） |
| `frontend/src/main.tsx`・`backend/src/index.ts`・`backend/src/types/**` | 対象外（起動処理・型定義のため） |
| 複数画面をまたぐ業務フロー | scenario |

**screen とscenario の境界**: 1画面で完結すれば screen / システム（他画面へ遷移する場合も「遷移したこと」だけを検証し、遷移先の表示は見ない）。2画面以上をまたいで状態が引き継がれれば scenario。

---

## ディレクトリ構成

### テスト仕様書

```
docs/tests/
├── db/         _test_list.md ＋ schema/ ・ repository/
├── api/        _test_list.md ＋ route/ ・ service/
├── screen/     _test_list.md ＋ logic/ ・ system/
├── common/     _test_list.md ＋ backend/ ・ frontend/
└── scenario/   _test_list.md ＋ _template.md
```

- 各層のディレクトリに `_template.md` を置く
- **登録簿（`_test_list.md`）は分類ごとに1つ。** 層ごとの作成状況を列で持つ（`スキーマ層`・`ルート層` 等）
  - ただし層がリソース区分を持たない分類（common）は列ではなく `## {層}` の**節**で分ける。層を持たない scenario はどちらも設けない
- リソース区分を持つ分類（db・api・screen）は層の下に `{リソース}/` を設ける

```
docs/tests/db/schema/AUTH/DB-AUTH-01.md      # スキーマ層
docs/tests/db/repository/AUTH/DB-AUTH-01.md  # リポジトリ層（同じ ID）
```

### テストコード

```
backend/src/tests/{db/{schema,repository}, api/{route,service}, common}/
frontend/src/tests/{screen/{logic,system}, common}/
e2e/specs/
```

ファイル名は仕様書の ID と同名に `.test.ts`（`.test.tsx`／`.spec.ts`）を付ける。

---

## テスト仕様書の必須セクション

| # | セクション | 内容 |
|---|---|---|
| 1 | タイトル | `# テスト仕様書 - {ID} {名称}` |
| 2 | 対象 | 層ごとに定める項目を表形式で記載（下表） |
| 3 | テストケース一覧 | TC 番号体系のセクションごとにテーブルを設ける |

| 分類 / 層 | 見出し | 記載する項目 |
|---|---|---|
| db / スキーマ | `## 対象テーブル` | テーブル名 / スキーマファイル |
| db / リポジトリ | `## 対象リポジトリ` | ID / 対象テーブル / ファイル |
| api / ルート | `## 対象API` | ID / メソッド / パス / 認証 / 成功時レスポンス |
| api / サービス | `## 対象サービス` | ID / 関数名 / ファイル / 使用するリポジトリ |
| screen / ロジック | `## 対象` | ID / 画面 / パス / スキーマ / フック / テストコード |
| screen / システム | `## 対象画面` | ID / 画面 / パス / モックする API |
| common | `## 対象モジュール` | ID / 対象 / 種別 / ファイル / 利用箇所数 |
| scenario | `## 対象シナリオ` | ID / 業務フロー名 / 通過する画面 / テストコード |

### 存在しないセクション

TC 番号範囲に対応する要素（クエリ・パラメータ・制約種別等）が存在しない場合、原則としてセクションごと設けない。

ただし**要素が無いこと自体が仕様として意味を持つ場合**（API ルート層のクエリ・パスパラメータ等）は、セクションを残してテーブルを省略し、該当が無い旨を一行明記する。

```markdown
### リクエストチェック（クエリ）（100〜199）

このAPIにはクエリパラメータが存在しないため、該当するテストケースはない。
```

---

## テストケース一覧の書き方

### テーブル形式

テストケースは以下の 3 列で記述する。

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | ...操作内容... | ...期待値... |

- **テストケースID**: `TC-XXX` 形式。TC 番号体系は下記を参照
- **テスト内容**: 「何をしたとき」を 1 行で記述する（操作主体は省略可）
- **期待するテスト結果**: ステータスコード・エラーコード・メッセージを `/` 区切りで記述する

---

## TC 番号体系

**番号帯は層ごとに独立している。** 同じ ID の仕様書でも層が違えば別ファイルなので、番号が重なっても問題ない。

### db / スキーマ層

| 範囲 | 区分 |
|---|---|
| 001〜099 | NOT NULL 制約（`notNull` が定義されていること） |
| 100〜199 | 一意制約（`isUnique` が定義されていること） |
| 200〜299 | デフォルト値・自動設定（`hasDefault`・`default`・`onUpdateFn`） |
| 300〜399 | 外部キー制約（参照先と `onDelete` が定義どおりであること） |
| 400〜499 | Enum 制約（`enumValues` が定義どおりであること） |
| 500〜599 | インデックス（検索・JOIN 用のインデックスが定義されていること） |

テーブルに該当する制約種別のみセクションを設ける。

> この層は**スキーマ定義（メタデータ）が仕様どおりであること**を検証する。実際に DB がその制約で動作することは検証しないため、テスト内容は「INSERT する」ではなく「**定義されていることを確認する**」と書く。DB の実挙動はリポジトリ層が担保する。

### db / リポジトリ層

| 範囲 | 区分 |
|---|---|
| 001〜099 | 取得系（条件に一致するレコードを返す・一致しなければ `undefined`） |
| 100〜199 | 絞り込み条件（論理削除・失効済みの除外など、WHERE 句が正しいこと） |
| 200〜299 | 登録・更新（保存された値・戻り値・更新対象の限定） |
| 300〜399 | トランザクション（`executor` を渡したときの参加・ロールバック） |

> 100番台は「除外されるべきレコードが返らないこと」を検証する区分。`isNull(deletedAt)` のような条件の欠落はここで捕まえる。

### api / ルート層

| 範囲 | 区分 |
|---|---|
| 001〜099 | 認証系 |
| 100〜199 | リクエストチェック（クエリ） |
| 200〜299 | リクエストチェック（パラム） |
| 300〜399 | リクエストチェック（ボディ） |
| 400〜499 | 分岐処理（ビジネスロジック・正常系バリエーション） |
| 500〜599 | エラー（500系） |

> `300〜399`（ボディ）のうち **`300〜373` は項目別、`374〜399` はボディ全体チェック用に予約**する。
> ボディ全体チェックは `TC-374`（リクエストボディを送信しない）・`TC-375`（Content-Type が `application/json` でない）に固定する。

### api / サービス層

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常系（戻り値） |
| 100〜299 | 分岐（条件ごとの戻り値・ログの `reason` 等の出し分け） |
| 300〜399 | 例外（`AppError` のステータス・コード・メッセージ） |
| 400〜499 | 副作用（repository の呼び出し引数・回数・呼ばれないこと） |

### screen / ロジック層

| 範囲 | 区分 |
|---|---|
| 001〜099 | 必須チェック（フィールドの省略・空文字・null） |
| 100〜499 | 形式・制約チェック（形式・文字数・禁止文字・ビジネスルール等） |
| 500〜599 | 正常系バリエーション（バリデーションを通過するパターン） |
| 600〜699 | API 変換（フォームデータ → API パラメータ変換） |
| 700〜799 | API エラー処理（エラー時の状態・メッセージ） |

### screen / システム層

| 範囲 | 区分 |
|---|---|
| 001〜099 | 初期表示（要素の存在・初期値・初期状態） |
| 100〜199 | 入力・操作（disabled 制御・ボタン活性） |
| 200〜299 | バリデーションエラーの表示（メッセージ内容・表示位置） |
| 300〜399 | API 成功時の表示・遷移 |
| 400〜499 | API 失敗時の表示 |

### common

対象の形が一定でないため、全対象で共通の3区分を使う。対象別の当てはめ方は `docs/rules/test/common.md` を参照。

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常系 |
| 100〜299 | 分岐・境界値 |
| 300〜399 | 例外 |

### scenario

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常フロー |
| 100〜199 | 異常フロー（途中で失敗して中断する） |
| 200〜299 | 権限・環境のバリエーション |

### 期待するテスト結果の書き方

| 状況 | 書き方 |
|---|---|
| 成功 | `204 No Content` / `200 / {内容の説明}` |
| 4xx バリデーション | `422 / VALIDATION_ERROR / {エラーメッセージ}` |
| 4xx 認証 | `401 / UNAUTHORIZED / {エラーメッセージ}` |
| 4xx 未検出 | `404 / NOT_FOUND / {エラーメッセージ}` |
| 4xx 重複 | `409 / CONFLICT / {エラーメッセージ}` |
| 500（plain Error） | `500 / INTERNAL_SERVER_ERROR（メッセージは実行環境依存のため検証しない）` |
| 500（AppError） | `500 / INTERNAL_SERVER_ERROR / {エラーメッセージ}` |
| 500（production） | `500 / INTERNAL_SERVER_ERROR / \`stack\` キーが存在しない` |

### TC 番号の連続性

- TC を追加した場合は、後続の TC 番号を繰り上げて一意性を保つ
- 削除した場合は欠番にせず、後続の番号を詰める

---

## テストコードの共通ルール

### TC 番号

`it()` の説明文の先頭に `TC-XXX:` を付ける。説明は日本語で記述する。

```ts
it("TC-001: Authorizationヘッダーなしでリクエストを送信する", async () => { ... });
it("TC-301: name を省略すると invalid になる", () => { ... });
```

### describe によるグループ化

`describe` は **対象 → TC 区分 → フィールド** の順にグループ化する。ネストは最大 3 段まで。

| 段 | 単位 | 例 |
|---|---|---|
| 1 | 対象（ID とテスト対象） | `API-AUTH-02 POST /api/v1/auth/signup` / `signUpSchema` |
| 2 | TC 番号体系の区分 | `リクエストチェック（ボディ）` / `必須チェック（001〜099）` |
| 3 | フィールド | `email` / `password` |

```ts
describe("API-AUTH-02 POST /api/v1/auth/signup", () => {
    describe("リクエストチェック（ボディ）", () => {
        describe("email", () => {
            it("TC-301: email を省略すると 422 になる", async () => { ... });
            it("TC-302: email に空文字を指定すると 422 になる", async () => { ... });
        });
    });
});
```

フィールド単位に分ける必要がない区分（認証系・エラー系など）は 2 段で止めてよい。**段を飛ばさない**（対象の直下にフィールドの `describe` を置かない）。

### 最小有効データ定数

テストファイルの先頭に最小有効データを定数として定義し、各テストで spread して使う。

| 種別 | 定数名 |
|---|---|
| API ルートテスト | `MIN_BODY` |
| フォームバリデーションテスト | `VALID_DATA` |

1画面に複数のフォーム（スキーマ）がある場合は `VALID_DATA_{用途}` のように用途で分けて定義する（例: `VALID_DATA_REQUEST`・`VALID_DATA_RESET`）。

```ts
/** 必須項目のみを含む最小有効なリクエストボディ */
const MIN_BODY = {
    name: "山田太郎",
    birthDate: "1990-01-15",
    // ...
};

// 各テストで上書き
const res = await post({ ...MIN_BODY, name: "" }, validToken);
```

### モック

- `vi.mock()` はファイルの先頭で宣言する
- `beforeEach` で `vi.clearAllMocks()` とデフォルト戻り値をリセットする
- 成功時は `mockResolvedValue(undefined)`（void の API は `undefined`）
- エラー時は `mockRejectedValueOnce(new Error(...))` または `mockRejectedValueOnce(new AppError(...))`

---

## 仕様書と実装の整合確認

仕様書に TC を追加・変更した場合はテストコードも同時に更新する。逆も同様。

| 観点 | 確認内容 |
|---|---|
| TC 数 | 仕様書の TC 数とテストコードの `it` 数が一致しているか |
| TC 番号 | 仕様書の TC-XXX ↔ テストコードの `it("TC-XXX: ...")` が対応しているか |
| エラーメッセージ | Zod スキーマのメッセージと `expect(...).toBe(...)` の文字列が一致しているか |
| 期待ステータス | 仕様書の期待結果と `expect(res.status).toBe(...)` が一致しているか |
