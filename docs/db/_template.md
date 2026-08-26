# テーブル名（英語・snake_case）
例: user_profiles

## テーブルID
DB-XXX-YY
<!-- 例: DB-AUTH-01 -->

## テーブル定義

| カラム名（snake_case） | 型 | 必須 | 一意 | デフォルト | 説明 |
|---|---|---|---|---|---|
| id | uuid | ✓ | ✓ | auto | PK |
| user_id | uuid | ✓ | - | - | ユーザーID（FK制約なし・docs/db/_user.md 参照） |
| created_at | timestamp | ✓ | - | now() | 作成日時 |
| updated_at | timestamp | ✓ | - | now() | 更新日時 |
| deleted_at | timestamp | - | - | - | 削除日時（論理削除） |

<!-- user_id はユーザーIDを持つ場合の記法。本番環境ではユーザーの実体が Gatekeeper 側にあるため -->
<!-- users.id への外部キーは張らず、説明欄にも FK → users.id と書かない（docs/db/_user.md 参照） -->

<!-- 型の選択肢 -->
<!-- uuid / varchar(N) / text / integer / boolean / date / timestamp / decimal(M,N) / {name} enum -->

## 外部キー
<!-- 外部キーがある場合のみ記載。なければ削除 -->
| カラム名 | 参照テーブル | 参照カラム | 削除時の動作 |
|---|---|---|---|
| {参照元カラム} | {参照テーブル} | id | cascade |

<!-- user_id → users.id を書いてよいのはローカル開発環境の認証専用テーブルのみ（現状は refresh_tokens（DB-AUTH-03）だけ） -->
<!-- 業務テーブルの user_id は「外部キー」セクションに記載せず、インデックスのみ付与する（docs/db/_user.md 参照） -->

<!-- 削除時の動作の選択肢: cascade / restrict / set null -->

## インデックス
<!-- 原則として FK カラムには必ずインデックスを付与する。それ以外は検索・JOIN で使うカラムや一意制約のみ記載。なければ削除 -->
| カラム名 | 種別 |
|---|---|
| user_id | index |
| email | unique |

## 備考
<!-- 特記事項があれば記載（保存形式・制約など） -->
- 電話番号・郵便番号はハイフンなしの数字のみで保存する