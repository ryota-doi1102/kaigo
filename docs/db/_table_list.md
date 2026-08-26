# テーブル一覧

## ルール
- IDは廃止しても再利用しない（永久欠番）
- 新規追加は末尾に追加する
- 関連テーブルの派生はサブID（DB-AUTH-01-1）で対応する

## 認証（AUTH）

| ID | テーブル名 | 状態 | ファイル | 説明 |
|---|---|---|---|---|
| DB-AUTH-01 | users | 有効 | docs/db/AUTH/DB-AUTH-01.md | ユーザー |
| DB-AUTH-02 | signup_tokens | 有効 | docs/db/AUTH/DB-AUTH-02.md | サインアップトークン |
| DB-AUTH-03 | refresh_tokens | 有効 | docs/db/AUTH/DB-AUTH-03.md | リフレッシュトークン |
| DB-AUTH-04 | password_reset_tokens | 有効 | docs/db/AUTH/DB-AUTH-04.md | パスワードリセットトークン |
