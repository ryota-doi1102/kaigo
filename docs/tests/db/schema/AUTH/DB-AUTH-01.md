# テスト仕様書 - DB-AUTH-01 users

## 対象テーブル

| 項目 | 内容 |
|---|---|
| テーブル名 | `users` |
| スキーマファイル | `backend/src/db/schema/DB-AUTH-01.ts` |

## テストケース一覧

### NOT NULL 制約（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `email` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-002 | `email` にデフォルト値が定義されていないことを確認する | `hasDefault` が `false` である |
| TC-003 | `password_hash` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-004 | `password_hash` にデフォルト値が定義されていないことを確認する | `hasDefault` が `false` である |
| TC-005 | `role` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-006 | `created_at` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-007 | `updated_at` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |

### 一意制約（100〜199）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `email` に一意制約が定義されていることを確認する | `isUnique` が `true` である |

### デフォルト値・自動設定（200〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-201 | `id` が主キーかつ自動採番であることを確認する | `primary` と `hasDefault` が `true` である |
| TC-202 | `role` のデフォルト値を確認する | `default` が `'MEMBER'` である |
| TC-203 | `created_at` にデフォルト値が定義されていることを確認する | `hasDefault` が `true` である |
| TC-204 | `updated_at` にデフォルト値が定義されていることを確認する | `hasDefault` が `true` である |
| TC-205 | `updated_at` に更新時の自動設定が定義されていることを確認する | `onUpdateFn` が関数である |

### Enum 制約（400〜499）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-401 | `role` の Enum 定義値を確認する | `enumValues` が `ADMIN` / `MEMBER` のみである |
