# テスト仕様書 - DB-AUTH-01 userRepository

## 対象リポジトリ

| 項目 | 内容 |
|---|---|
| ID | DB-AUTH-01 |
| 対象テーブル | `users` |
| ファイル | `backend/src/repositories/userRepository.ts` |

## テストケース一覧

### 取得系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `findActiveByEmail` にメールアドレスが一致するユーザーを検索する | 該当ユーザーが返る |
| TC-002 | `findActiveByEmail` にメールアドレスが一致しない条件で検索する | `undefined` が返る |
| TC-003 | `findByEmail` にメールアドレスが一致するユーザーを検索する | 該当ユーザーが返る |
| TC-004 | `findByEmail` にメールアドレスが一致しない条件で検索する | `undefined` が返る |
| TC-005 | `findById` に ID が一致するユーザーを検索する | 該当ユーザーが返る |
| TC-006 | `findById` に ID が一致しない条件で検索する | `undefined` が返る |

### 絞り込み条件（100〜199）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | 退会済み（`deleted_at` 設定済み）のユーザーを `findActiveByEmail` で検索する | `undefined` が返る |
| TC-102 | 退会済み（`deleted_at` 設定済み）のユーザーを `findByEmail` で検索する | 該当ユーザーが返る（重複チェック用のため除外しない） |

### 登録・更新（200〜299）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-201 | `create` にメールアドレス・パスワードハッシュ・ロールを指定して作成する | 指定した値が保存され、作成したレコードが返る |
| TC-202 | `create` で作成したレコードの自動設定カラムを確認する | `id`・`created_at`・`updated_at` にデフォルト値が入り、`deleted_at` が `null` である |
| TC-203 | `updatePasswordHash` で対象ユーザーのパスワードハッシュを更新する | 指定した ID のユーザーの `password_hash` が更新される |
| TC-204 | 2件のユーザーが存在する状態で `updatePasswordHash` を1件に対して実行する | 対象外のユーザーの `password_hash` は更新されない |
| TC-205 | `updatePasswordHash` 実行後の `updated_at` を確認する | 更新前より新しい日時へ自動更新される |

### トランザクション（300〜399）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-301 | トランザクション内で `create` を実行し、途中で例外を投げる | 作成が取り消され、ユーザーが存在しない |
