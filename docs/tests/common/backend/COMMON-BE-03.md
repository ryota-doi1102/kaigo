# テスト仕様書 - COMMON-BE-03 エラーハンドラー

## 対象モジュール

| 項目 | 内容 |
|---|---|
| ID | COMMON-BE-03 |
| 対象 | `AppError` / `errorHandler` / `notFoundHandler` |
| 種別 | ミドルウェア |
| ファイル | `backend/src/middleware/error.ts` |
| 利用箇所数 | 10 |
| テストコード | `backend/src/tests/common/COMMON-BE-03.test.ts` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `AppError(404, "NOT_FOUND", ...)` を throw する | 404 / `NOT_FOUND` / メッセージがレスポンスに変換される |
| TC-002 | `AppError` を生成する | `statusCode` / `code` / `message` / `name` を保持し `Error` のインスタンスである |
| TC-003 | 存在しないパスへリクエストする | 404 / `NOT_FOUND` が返る |

### 分岐・境界値（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `SyntaxError` を throw する | 400 / `BAD_REQUEST` / `リクエストの形式が正しくありません` |
| TC-102 | `AppError` 以外の `Error` を throw する | 500 / `INTERNAL_SERVER_ERROR` |
| TC-103 | 非 Error の値を `errorHandler` に渡す | 500 / `INTERNAL_SERVER_ERROR` |
| TC-104 | 非本番環境で予期しないエラーが発生する | エラーメッセージがそのまま返る |

### 例外（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | `NODE_ENV=production` で予期しないエラーが発生する | `Internal server error` に置き換わり、元のメッセージが含まれない |
| TC-302 | `NODE_ENV=production` でエラーレスポンスを受け取る | レスポンスに `stack` キーが存在しない |
| TC-303 | `NODE_ENV=production` で `AppError` が発生する | 利用者向けメッセージは隠蔽されずそのまま返る |

## 備考

- Hono のテスト用アプリに `app.onError(errorHandler)` / `app.notFound(notFoundHandler)` を組み込んで検証する
- **TC-103 のみハンドラーを直接呼ぶ。** Hono は非 Error の throw を `onError` に渡さず再 throw するため、アプリ経由では到達できない防御的分岐である
- 環境変数は `vi.stubEnv` で制御し、`afterEach` で `vi.unstubAllEnvs()` する
- ロガーはモックしない（COMMON-BE-02 と同じ方針）
