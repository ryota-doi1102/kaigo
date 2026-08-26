# テスト仕様書 - COMMON-FE-03 frontend ロガー

## 対象モジュール

| 項目 | 内容 |
|---|---|
| ID | COMMON-FE-03 |
| 対象 | `getAppLogger` / `initLogger` |
| 種別 | 共通処理 |
| ファイル | `frontend/src/lib/logger.ts` |
| 利用箇所数 | 2 |
| テストコード | `frontend/src/tests/common/COMMON-FE-03.test.ts` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `getAppLogger(["screens", "SCR-AUTH-01"])` を呼ぶ | カテゴリが `["app", "screens", "SCR-AUTH-01"]` になる |
| TC-002 | 3階層のカテゴリを渡す | 渡した順序を保って `app` の後ろに連結される |
| TC-003 | 取得したロガーのメソッドを確認する | `debug` / `info` / `warn` / `error` がすべて関数である |
| TC-004 | `initLogger()` を呼ぶ | 例外なく `undefined` で解決する |

### 分岐・境界値（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | 空配列を渡す | カテゴリが `["app"]` のみになる |
| TC-102 | 同じカテゴリで2回呼ぶ | 同一のロガーインスタンスが返る |
| TC-103 | 設定していないカテゴリでログを出力する | 例外にならない |

## 備考

- **ロガーはモックしない**（`docs/rules/test/common.md`「注意事項」）
- LogTape の `configure()` は二重呼び出しで失敗するため、`initLogger` を呼ぶ TC は TC-004 の1件に限る
- 引数は型で制約され不正入力の経路が無いため、**例外（300〜399）のセクションは設けない**
- 本番/開発の出し分けは `import.meta.env.PROD` に依存するため検証対象にしない
