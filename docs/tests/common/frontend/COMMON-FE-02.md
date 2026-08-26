# テスト仕様書 - COMMON-FE-02 トークン管理

## 対象モジュール

| 項目 | 内容 |
|---|---|
| ID | COMMON-FE-02 |
| 対象 | `setTokens` / `getAccessToken` / `getRefreshToken` / `clearTokens` / `isAuthenticated` |
| 種別 | 共通処理 |
| ファイル | `frontend/src/lib/auth.ts` |
| 利用箇所数 | 3 |
| テストコード | `frontend/src/tests/common/COMMON-FE-02.test.ts` |

## テストケース一覧

### 正常系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `setTokens` を呼ぶ | 両トークンが `localStorage` に保存される |
| TC-002 | 保存後に `getAccessToken` を呼ぶ | 保存したアクセストークンが返る |
| TC-003 | 保存後に `getRefreshToken` を呼ぶ | 保存したリフレッシュトークンが返る |
| TC-004 | `clearTokens` を呼ぶ | 両トークンが削除される |
| TC-005 | 保存後に `isAuthenticated` を呼ぶ | `true` が返る |

### 分岐・境界値（100〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | 未保存で `getAccessToken` を呼ぶ | `null` が返る |
| TC-102 | 未保存で `getRefreshToken` を呼ぶ | `null` が返る |
| TC-103 | 未保存で `isAuthenticated` を呼ぶ | `false` が返る |
| TC-104 | `clearTokens` 後に `isAuthenticated` を呼ぶ | `false` が返る |
| TC-105 | `setTokens` を2回呼ぶ | 後の値で上書きされる |
| TC-106 | セッション固有キーがある状態で `setTokens` を呼ぶ | `userListSearchState` が削除される |
| TC-107 | セッション固有キーがある状態で `clearTokens` を呼ぶ | `userListSearchState` が削除される |
| TC-108 | 未保存で `clearTokens` を呼ぶ | 例外にならない |
| TC-109 | 空文字のトークンを保存して `isAuthenticated` を呼ぶ | `true` が返る（存在判定のため） |
| TC-110 | セッション固有以外のキーがある状態で `clearTokens` を呼ぶ | そのキーは削除されない |

## 備考

- 画面テストは 4 ファイルでこのモジュールをモックするため、実挙動を担保するのはこの仕様書のみ
- `localStorage` はモックせず実物を使う。ただし jsdom 29.1.1 は `getItem` 等のメソッドを提供しないため、`frontend/src/tests/setup.ts` で in-memory の Storage を差し込んでいる（環境の穴埋めであり対象コードはモックしない）
- TC-106・TC-107 は、ユーザーが切り替わったときに前のユーザーの検索条件が残らないことを担保する
