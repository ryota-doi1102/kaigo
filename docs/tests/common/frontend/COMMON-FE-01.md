# テスト仕様書 - COMMON-FE-01 API クライアント

## 対象モジュール

| 項目 | 内容 |
|---|---|
| ID | COMMON-FE-01 |
| 対象 | `apiFetch` / `ApiError` |
| 種別 | API クライアント |
| ファイル | `frontend/src/lib/api/client.ts` |
| 利用箇所数 | 2 |
| テストコード | `frontend/src/tests/common/COMMON-FE-01.test.ts` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | パスとオプションを指定して呼ぶ | 同じパス・メソッド・ボディで `fetch` が呼ばれる |
| TC-002 | オプションなしで呼ぶ | `Content-Type: application/json` が設定される |
| TC-003 | 成功レスポンスを受け取る | レスポンスの JSON がそのまま返る |

### 分岐・境界値（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | アクセストークンがある状態で呼ぶ | `Authorization: Bearer {token}` が付与される |
| TC-102 | アクセストークンがない状態で呼ぶ | `Authorization` ヘッダーが付与されない |
| TC-103 | 呼び出し側で `headers` を指定する | 指定したヘッダーが反映される |
| TC-104 | 204 No Content が返る | `undefined` が返る |
| TC-201 | 4xx（409）が返る | `ApiError` が throw される |
| TC-202 | 422 で複数メッセージが返る | `ApiError` の `status` と `messages` に保持され、`message` は先頭要素になる |
| TC-203 | 5xx（500）が返る | `ApiError` が throw され `status` が 500 になる |
| TC-204 | エラーボディに `messages` が無い | `["エラーが発生しました"]` が使われる |

### 例外（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | 401 かつアクセストークンがある | `clearTokens()` が呼ばれる |
| TC-302 | 401 かつアクセストークンがない | `clearTokens()` は呼ばれず `ApiError` が throw される |
| TC-303 | `fetch` が reject する（通信失敗） | そのエラーがそのまま伝播する |
| TC-304 | `ApiError` に文字列のメッセージを渡す | `messages` が配列として保持される |

## 備考

- 画面テストは `@/lib/api/auth` をモックするため `apiFetch` は常にバイパスされる。**全 API 呼び出しの土台**であり、実挙動を担保するのはこの仕様書のみ
- `fetch` は `vi.stubGlobal` で差し替え、`afterEach` で `vi.unstubAllGlobals()` する
- レスポンスは `new Response(...)` で組み立てる（プレーンオブジェクトでは `res.json()` が動かない）
- トークン取得元（`@/lib/auth`）はモックする。トークン管理自体の検証は COMMON-FE-02 が担当
