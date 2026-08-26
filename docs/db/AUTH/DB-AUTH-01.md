# users

## テーブルID
DB-AUTH-01

## テーブル定義

| カラム名（snake_case） | 型 | 必須 | 一意 | デフォルト | 説明 |
|---|---|---|---|---|---|
| id | uuid | ✓ | ✓ | auto | PK |
| email | varchar(255) | ✓ | ✓ | - | メールアドレス |
| password_hash | varchar(255) | ✓ | - | - | ハッシュ化済みパスワード |
| role | user_role enum | ✓ | - | `'MEMBER'` | 権限（ADMIN / MEMBER） |
| created_at | timestamp | ✓ | - | now() | 作成日時 |
| updated_at | timestamp | ✓ | - | now() | 更新日時 |
| deleted_at | timestamp | - | - | - | 削除日時（論理削除） |

## インデックス

| カラム名 | 種別 |
|---|---|
| email | unique |

## 備考

- `password_hash` には平文パスワードを保存しない。必ず bcrypt 等でハッシュ化してから保存する
- `deleted_at` は論理削除用。物理削除は行わない
- `updated_at` は Drizzle の `$onUpdate` によりレコード更新時に自動で現在時刻へ更新される
- `role` は PostgreSQL Enum 型（`user_role`）。有効値は `'MEMBER'`（一般）/ `'ADMIN'`（管理者）。値の定義は `shared/constants/roles.ts`（`UserRole`）を参照する
- カラムのデフォルト値は `'MEMBER'`。サインアップ時は画面で選択した値が使用される
- 本番環境ではロールは Gatekeeper 側で管理される（`docs/overview.md` 参照）。この列はローカル開発環境の認証で使用する
- このテーブルはローカル開発環境の認証専用であり、本番環境ではレコードが登録されない。ユーザーを参照する業務テーブルの設計ルール（FK を張らない等）は `docs/db/_user.md` を参照する
