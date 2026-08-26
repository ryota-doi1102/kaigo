# DB テスト仕様書一覧

## ルール

- ID は DB 仕様書（`docs/db/`）のテーブル ID と同一にする
- ID は廃止しても再利用しない（永久欠番）
- 層ごとの仕様書は `schema/{リソース}/` と `repository/{リソース}/` に配置する
- 層の列は作成済みなら ✅、未作成なら `-` を記載する

## 認証（AUTH）

| ID | テーブル名 | スキーマ層 | リポジトリ層 | 説明 |
|---|---|---|---|---|
| DB-AUTH-01 | users | ✅ | ✅ | ユーザー |
| DB-AUTH-02 | signup_tokens | ✅ | ✅ | サインアップトークン |
| DB-AUTH-03 | refresh_tokens | ✅ | ✅ | リフレッシュトークン |
| DB-AUTH-04 | password_reset_tokens | ✅ | ✅ | パスワードリセットトークン |
