# refresh_tokens

## テーブルID
DB-AUTH-03

## テーブル定義

| カラム名（snake_case） | 型 | 必須 | 一意 | デフォルト | 説明 |
|---|---|---|---|---|---|
| id | uuid | ✓ | ✓ | auto | PK |
| user_id | uuid | ✓ | - | - | FK → users.id（トークン発行対象のユーザー） |
| token | varchar(255) | ✓ | ✓ | - | リフレッシュ用トークン（UUID v4） |
| expires_at | timestamp | ✓ | - | - | 有効期限（発行時刻 + 1日） |
| created_at | timestamp | ✓ | - | now() | 発行日時 |
| revoked_at | timestamp | - | - | - | 無効化日時 |

## 外部キー

| カラム名 | 参照テーブル | 参照カラム | 削除時の動作 |
|---|---|---|---|
| user_id | users | id | cascade |

## インデックス

| カラム名 | 種別 |
|---|---|
| token | unique |
| user_id | index |

## 備考

- `token` は `crypto.randomUUID()` で生成した UUID v4 形式
- `expires_at` カラムでトークンの有効期限を管理する（発行時刻 + 1日）
- `revoked_at` が NULL でない場合は無効化済みトークン
- このテーブルはローカル開発環境の認証専用であり、本番環境では使用しない（本番の認証は Gatekeeper に委譲する。`docs/db/_user.md` 参照）
- `user_id` に `users.id` への外部キーを張っているのは、**ローカル開発環境の認証専用テーブルに限る**という例外に該当するため。本番でも使用する業務テーブルからは FK を張らない
