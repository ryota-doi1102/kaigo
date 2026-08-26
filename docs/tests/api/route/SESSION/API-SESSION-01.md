# テスト仕様書 - API-SESSION-01 セッション情報取得

## 対象API

| 項目 | 内容 |
|---|---|
| ID | API-SESSION-01 |
| メソッド | GET |
| パス | /api/v1/session |
| 認証 | JWT 必須 |
| 成功時レスポンス | 200 OK（`data: { id, email, role }`） |

このAPIは `production` のみ有効なため、テストは本番と同じ Gatekeeper Introspection 経由の認証（`access_token` Cookie）を前提とする。Gatekeeper への通信（`fetch`）はスタブし、実際の Gatekeeper には接続しない。認証処理の仕様は `docs/api/_auth.md` を参照。

## テストケース一覧

### 認証系（001〜099）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `access_token` Cookie なしでリクエストを送信する | 401 / UNAUTHORIZED / 認証が必要です |
| TC-002 | Introspection が 401 を返す（無効・期限切れトークン） | 401 / UNAUTHORIZED / トークンが無効です |
| TC-003 | `access_token` Cookie を付与せず `Authorization: Bearer <token>` のみを付与する | 401 / UNAUTHORIZED / 認証が必要です（本番は Cookie のみを参照する） |
| TC-004 | Introspection の `roles[]` に自アプリ（`GATEKEEPER_CLIENT_APP_ID`）のロールが含まれない | 403 / FORBIDDEN / この操作を行う権限がありません |

---

### リクエストチェック（クエリ）（100〜199）

このAPIにはクエリパラメータが存在しないため、該当するテストケースはない。

---

### リクエストチェック（パラム）（200〜299）

このAPIにはURLパスパラメータが存在しないため、該当するテストケースはない。

---

### リクエストチェック（ボディ）（300〜399）

このAPIは GET のためリクエストボディが存在せず、該当するテストケースはない。

---

### 分岐処理（400〜499）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-401 | 自アプリのロールが `MEMBER` 1件のみのトークンでリクエストを送信する | 200 / `data.role` が `"MEMBER"` |
| TC-402 | 自アプリのロールに `ADMIN` と `MEMBER` の両方を持つトークンでリクエストを送信する | 200 / `data.role` が `"ADMIN"`（ADMIN を優先する） |
| TC-403 | 自アプリのロールに加えて他アプリのロール（`ADMIN`）を持つトークンでリクエストを送信する | 200 / 自アプリ分のロールのみで判定される |
| TC-404 | 正常なリクエストのレスポンス形式を確認する | 200 / `status_code: 200`・`is_success: true`・`data` に `id`・`email`・`role` が含まれる |
| TC-405 | `data.id`・`data.email` が Introspection のレスポンス（`userId`・`email`）と一致することを確認する | 200 / 認証コンテキスト由来の値が返る |
| TC-406 | `users` テーブルに該当ユーザーのレコードが存在しない状態でリクエストを送信する | 200 / 自DBを参照しないため正常に返る（`docs/api/_user.md`） |

---

### エラー（500〜599）

このAPIは DB を参照しないため、DB 起因のエラー（規約の標準 TC-501・TC-502）は該当しない。外部サービス（Gatekeeper）起因のエラーを確認する。

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | Introspection API の呼び出しが通信エラーで失敗する | 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |
| TC-502 | Introspection が 401 以外の非200（例: 503）を返す | 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |
| TC-503 | Introspection のレスポンスに `roleType` が含まれない（スキーマ検証失敗） | 500 / INTERNAL_SERVER_ERROR / 予期せぬエラーが発生しました |
| TC-504 | `GATEKEEPER_BASE_URL` が未設定の状態でリクエストを送信する | 500 / INTERNAL_SERVER_ERROR / Gatekeeper connection is not configured |
| TC-505 | `GATEKEEPER_CLIENT_APP_ID` が未設定の状態でリクエストを送信する | 500 / INTERNAL_SERVER_ERROR / Gatekeeper connection is not configured |
| TC-506 | `NODE_ENV=production` 時に 500 エラーが発生した場合、スタックトレースがレスポンスに含まれないことを確認する | 500 / INTERNAL_SERVER_ERROR / `stack` キーが存在しない |

---

## 備考

- `production` 以外の環境でルーティングに登録されない（404 になる）ことは `backend/src/index.ts` の登録条件の責務であり、ルート単体のテストでは検証しない
- TC-503 は `docs/overview.md` に記載の既知のブロッカー（Gatekeeper が `roleType` を返さない状態）と同じ挙動を確認するケースにあたる
