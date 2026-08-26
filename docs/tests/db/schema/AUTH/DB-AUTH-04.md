# テスト仕様書 - DB-AUTH-04 password_reset_tokens

## 対象テーブル

| 項目 | 内容 |
|---|---|
| テーブル名 | `password_reset_tokens` |
| スキーマファイル | `backend/src/db/schema/DB-AUTH-04.ts` |

## テストケース一覧

### NOT NULL 制約（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `email` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-002 | `email` にデフォルト値が定義されていないことを確認する | `hasDefault` が `false` である |
| TC-003 | `token` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-004 | `token` にデフォルト値が定義されていないことを確認する | `hasDefault` が `false` である |
| TC-005 | `expires_at` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |
| TC-006 | `expires_at` にデフォルト値が定義されていないことを確認する | `hasDefault` が `false` である |
| TC-007 | `created_at` に NOT NULL 制約が定義されていることを確認する | `notNull` が `true` である |

### 一意制約（100〜199）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `token` に一意制約が定義されていることを確認する | `isUnique` が `true` である |

### デフォルト値・自動設定（200〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-201 | `id` が主キーかつ自動採番であることを確認する | `primary` と `hasDefault` が `true` である |
| TC-202 | `created_at` にデフォルト値が定義されていることを確認する | `hasDefault` が `true` である |

### インデックス（500〜599）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | `email` にインデックスが定義されていることを確認する | `password_reset_tokens_email_idx` が `email` に対して定義されている |
