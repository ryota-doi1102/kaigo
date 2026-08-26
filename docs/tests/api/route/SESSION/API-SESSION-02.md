# テスト仕様書 - API-SESSION-02 サインイン画面へのリダイレクト

## 対象API

| 項目 | 内容 |
|---|---|
| ID | API-SESSION-02 |
| メソッド | GET |
| パス | /api/v1/session/redirect |
| 認証 | 不要 |
| 成功時レスポンス | 302 Found（`Location: {GATEKEEPER_BASE_URL}/auth/sign-in`） |

このAPIは `production` のみ有効だが、未認証時に遷移させるエンドポイントのため `requireAuth()` を適用しない。Gatekeeper への通信も行わず、環境変数から組み立てたURLへリダイレクトするだけのため、Introspection のスタブは不要。

## テストケース一覧

### 認証系（001〜099）

このAPIは認証不要のため、認証チェックは行わない。認証情報を付与しても無視されることを確認する。

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `access_token` Cookie なしでリクエストを送信する | 302 Found（認証不要のため正常にリダイレクトする） |
| TC-002 | 無効な `access_token` Cookie を付与してリクエストを送信する | 302 Found（Cookie は検証されず無視される） |
| TC-003 | `Authorization: Bearer invalid_token` を付与してリクエストを送信する | 302 Found（Authorization ヘッダーは無視される） |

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
| TC-401 | `GATEKEEPER_BASE_URL` を設定した状態でリクエストを送信する | 302 / `Location` が `{GATEKEEPER_BASE_URL}/auth/sign-in` |
| TC-402 | レスポンスボディが空であることを確認する | 302 / ボディなし（JSON を返さない） |
| TC-403 | `GATEKEEPER_BASE_URL` に末尾スラッシュを含む値（例: `https://gatekeeper.example.com/`）を設定する | 302 / `Location` は末尾スラッシュを除去した `https://gatekeeper.example.com/auth/sign-in` |

---

### エラー（500〜599）

このAPIは DB・外部サービスを参照しないため、DB 起因のエラー（規約の標準 TC-501・TC-502）は該当しない。環境変数の設定不備によるエラーを確認する。

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | `GATEKEEPER_BASE_URL` が未設定の状態でリクエストを送信する | 500 / INTERNAL_SERVER_ERROR / サーバーエラーが発生しました |
| TC-502 | `GATEKEEPER_BASE_URL` に空文字 `""` を設定した状態でリクエストを送信する | 500 / INTERNAL_SERVER_ERROR / サーバーエラーが発生しました |
| TC-503 | `NODE_ENV=production` 時に 500 エラーが発生した場合、スタックトレースがレスポンスに含まれないことを確認する | 500 / INTERNAL_SERVER_ERROR / `stack` キーが存在しない |

---

## 備考

- `production` 以外の環境でルーティングに登録されない（404 になる）ことは `backend/src/index.ts` の登録条件の責務であり、ルート単体のテストでは検証しない
- リダイレクト先の Gatekeeper の URL は backend だけが知る値のため、レスポンスに含まれるのは `Location` ヘッダーのみで、ボディには一切含めない（`docs/api/SESSION/API-SESSION-02.md` の備考を参照）
