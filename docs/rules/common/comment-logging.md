# コメント・ロギング共通規約

フロントエンド・バックエンド共通のコメントおよびログ出力に関するルール。

---

## コメント

- 関数には何をする関数かを簡潔に説明するコメントを記載する
- 分岐処理（`if` / `try-catch`）ごとに、その条件・意図を説明するコメントをつける

```ts
// メールアドレスでユーザーを検索し、存在しない場合はエラーをスローする
const findUserByEmail = async (email: string): Promise<User> => {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  })

  // ユーザーが見つからない場合は 404 エラー
  if (!user) {
    throw new AppError(404, "NOT_FOUND", "ユーザーが見つかりません")
  }

  return user
}
```

```ts
try {
  // DB にユーザーを新規登録する
  await db.insert(users).values(newUser)
} catch (error) {
  // メールアドレス重複（一意制約違反）の場合は 409 エラー
  if (isUniqueConstraintError(error)) {
    throw new AppError(409, "CONFLICT", "このメールアドレスはすでに使用されています")
  }
  // その他の DB エラーはそのまま上位に伝播させる
  throw error
}
```

---

## ロギング

- `console.log` は使用禁止
- **LogTape** を使用してログを出力する
- 不具合箇所を特定しやすいよう、処理の要所にログを入れる
- ログレベルの使い分け：
  - `error`: エラーレスポンスを返すとき（例外をスローする直前、または catch でエラーを処理するとき）。**ただし下記 `warn` に該当するものは除く**
  - `warn`: 条件未達で早期 return するとき（正常系だが想定外の状態）、および**クライアント起因で確定するエラー**（400 BAD_REQUEST・422 VALIDATION_ERROR、認証ミドルウェア由来の 401・403）
  - `info`: リクエスト受付・主要処理の開始・完了など通常フロー
  - `debug`: 詳細なデバッグ情報（開発時のみ）

> ステータスコードとレベルの対応は `docs/rules/spec/api.md` の「ログレベル」が正となる。未認証・トークン切れ・入力ミスは日常的に発生するため `warn`、業務ロジックで判定する 401・403・404・409 と 500 は `error`。
- ログ出力内容は仕様書（`docs/api/{リソース}/API-XXX-YY.md`）の処理フロー表「ログレベル」「ログ表示内容」列に記載する

### ログを出力するポイント

処理が失敗したときに**どこで落ちたかを追跡して原因を特定できる**よう、以下のタイミングで必ずログを出力する。

| タイミング | レベル | メッセージ例 |
|---|---|---|
| API の実行開始・処理終了 | `info` | `サインイン処理開始` / `サインイン完了` |
| 関数の処理開始時（先頭） | `debug` | `ユーザー検索を開始` |
| 分岐処理の成功時 | `debug` | `バリデーション成功` |
| 分岐処理の失敗時 | `warn` / `error` | `JSONパース失敗` / `ユーザーが見つからない` |
| 外部通信（DB・外部API）の送信前 | `debug` | `Introspection API を送信` |
| 外部通信の結果 | `debug` / `error` | `Introspection 応答`（`status`・`ms` を付与） |
| ボタン押下（フロントエンド） | `debug` | `サインインボタン押下` |
| 画面遷移（フロントエンド） | `debug` | `画面遷移` |
| API 呼び出し失敗（フロントエンド） | `warn` / `error` | `サインインAPI失敗` |

- API のエントリポイントの開始・終了は `info`、そこから呼ばれる各関数の先頭は `debug`
- 分岐処理は成功・失敗の両方にログを入れ、仕様書の処理フロー表と 1 対 1 で対応させる
- 失敗時の `warn` / `error` の使い分けは `docs/rules/spec/api.md` の「ログレベル」に従う
- ボタン押下は `{ボタン名}ボタン押下` 形式で統一する（画面仕様書のフローチャート起点ノードと揃える）

### ログの書き方

- **変数は必ず第2引数の構造化フィールドで渡す。** メッセージ文字列に値を埋め込まない
- 対象を一意に特定できるキー（`userId` / `{リソース}Id` 等）を必ず含める（メールアドレス等の連絡先は識別子として使わない → 「ログに出してはいけない情報」）
- `catch` では必ず `message` を構造化フィールドに出す。`stack` も併せて出す（本番レスポンスには含めない）
  - 例外: クライアント起因で確定するエラー（400 の JSON パース失敗、401 のトークン検証失敗など）は、スタックが自コードを指さず原因特定に寄与しないため `message` のみでよい
- カテゴリは backend が `["services", "{リソース}", "{API-ID}"]`、frontend が `["screens", "{SCR-ID}"]`

```ts
// ✅ 変数は構造化フィールドで渡す
logger.info("サインイン完了", { userId });

// ❌ メッセージ文字列に埋め込まない
logger.info(`サインイン完了: userId=${userId}`);

// catch ではスタックも出す
catch (error) {
  logger.error("API 呼び出し失敗", {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
}
```

### ログに出してはいけない情報

原因特定のためのログが漏洩経路にならないよう、以下は出力しない。

| 禁止 | 代替 |
|---|---|
| パスワード・パスワードハッシュ | 出力しない |
| アクセストークン・リフレッシュトークン・Cookie 値 | 出力しない（必要なら先頭8文字のみ） |
| 認証ヘッダーの値 | ヘッダーの有無のみ |
| 個人情報（氏名・住所等） | 出力しない（`userId` 等の識別子で代替する） |
| 連絡先（電話番号・メールアドレス等） | 出力しない（`userId` 等の識別子で代替する。認証前で識別子が無い場合のみマスクした値を出す） |

個人情報・連絡先そのものはログに出さず、**識別子（`userId` / `{リソース}Id`）で対象を特定する**。サインアップ・サインインのように認証が完了しておらず識別子が存在しない場面に限り、マスクした値（メールアドレスはローカル部の先頭1文字のみ残して `t***@example.com`）を出力してよい。

**ログ出力例：**

> `getAppLogger` は内部でカテゴリの先頭に `"app"` を付与する（`backend/src/lib/logger.ts`・`frontend/src/lib/logger.ts`）。呼び出し側で `"app"` を渡さない。カテゴリは backend が `["services"|"routes"|"middleware"|"lib", {リソース}, {ID}]`、frontend が `["screens", {SCR-ID}]`。

```ts
import { getAppLogger } from "../lib/logger.js"

const logger = getAppLogger(["services", "auth", "API-AUTH-01"])

// リクエスト受付（認証前のため識別子が無い。メールアドレスはマスクする）
logger.info("サインアップリクエストを受信", { email: maskEmail(email) })

// 条件未達で早期 return（warn）
if (existingToken) {
  logger.warn("有効なトークンが既に存在するためスキップ", { email: maskEmail(email) })
  return existingToken
}

// エラーレスポンスを返すとき（error）
logger.error("メールアドレスが重複しています", { email: maskEmail(email) })
throw new AppError(409, "CONFLICT", "このメールアドレスはすでに使用されています")

// 認証後は識別子を使う（マスク不要）
logger.info("サインイン完了", { userId })
```
