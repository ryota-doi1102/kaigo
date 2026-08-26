# サインイン画面

メールアドレスとパスワードを入力してアカウントにサインインする画面。

## 基本情報

| 項目 | 内容 |
|---|---|
| ID | SCR-AUTH-01 |
| パス | /sign-in |
| 認証 | 不要 |
| 概要 | メールアドレスとパスワードを入力してサインインする画面 |

## ファイル構成

| ファイル | 役割 |
|---|---|
| `index.tsx` | ページコンポーネント（UI） |
| `useSignIn.ts` | フォームロジック（RHF） |

## 機能一覧

| ID | 機能名 | 機能概要 |
|---|---|---|
| F01 | サインインフォーム | メールアドレス・パスワードを入力してサインインする |
| F02 | 画面リンク | パスワードリセット画面・サインアップ画面へのリンクを提供する |

---

### F01 サインインフォーム

#### 項目一覧

| # | 項目名 | 入力形式 | データ形式 | バリデーション | 備考 |
|---|---|---|---|---|---|
| 1 | メールアドレス | テキスト | string | 必須・TypeScript 型制約（string 型・null 不可） | |
| 2 | パスワード | パスワード | string | 必須・TypeScript 型制約（string 型・null 不可） | マスク表示 |

#### バリデーション仕様

- バリデーションライブラリ: zod + React Hook Form
- バリデーションタイミング: サインインボタン押下時（送信時のみ）
- エラーメッセージ表示位置: 各フィールドの直下
- スキーマ定義: `shared/schemas/auth.ts` の `signinFormSchema`

| フィールド | ルール | エラーメッセージ |
|---|---|---|
| メールアドレス | 必須項目 | メールアドレスは必須項目です |
| メールアドレス | 文字列型であること | 入力された値が文字列形式ではありません |
| パスワード | 必須項目 | パスワードは必須項目です |
| パスワード | 文字列型であること | 入力された値が文字列形式ではありません |

> サインインではメール形式・パスワード強度を検証しない（入力値の妥当性は認証結果で判断し、形式の手がかりを与えないため）。

#### ボタン

| ボタン名 | 動作 |
|---|---|
| サインイン | サインイン処理を実行する |

#### 処理フロー

| ID | 処理内容 | 失敗時処理 | エラーメッセージ | ログ表示内容 |
|---|---|---|---|---|
| F01-01 | サインイン処理開始 | - | - | `[DEBUG] サインインボタン押下` { email: マスク済み } |
| F01-02 | 全フィールド・サインインボタン・画面リンクを disabled にする | - | - | - |
| F01-03 | `POST /api/v1/auth/signin` にリクエストを送信する | フォームの下部にエラーメッセージを表示し、disabled を解除する | （API エラーメッセージ） | `[DEBUG] サインイン API リクエストを送信` { email: マスク済み } |
| F01-04 | レスポンスの `data.accessToken`・`data.refreshToken` が存在することを確認する | フォームの下部にエラーメッセージを表示し、disabled を解除する | サーバーエラーが発生しました | `[DEBUG] レスポンスのトークンを検証` { email: マスク済み } |
| F01-05 | `data.accessToken`・`data.refreshToken` をローカルに保存する | - | - | `[DEBUG] トークンを保存` { email: マスク済み } |
| F01-06 | ホーム画面（`/`）へ遷移する | - | - | `[DEBUG] 画面遷移` { to } |

> F01-03〜F01-06 のいずれかで例外が発生した場合、`[ERROR] サインインAPI失敗` { email: マスク済み, message, stack } を出力する。

> メールアドレスは認証前で `userId` が使えないため、`maskEmail()`（`shared/utils`）でマスクした値を出力する（→ `docs/rules/common/comment-logging.md`「ログに出してはいけない情報」）。

```mermaid
flowchart TD
    A[サインインボタン押下] --> B([DEBUG: 処理を開始])
    B --> C[フィールド・ボタン・リンクを disabled 化]
    C --> D([DEBUG: API リクエストを送信])
    D --> E[POST /api/v1/auth/signin]
    E --> EC{APIチェック}
    EC -->|失敗| EL1([ERROR: API エラー])
    EL1 --> ERR1[エラー表示・disabled 解除]
    EC -->|成功| F([DEBUG: レスポンスを検証])
    F --> G{レスポンスチェック}
    G -->|NG| EL2([ERROR: レスポンス異常])
    EL2 --> ERR2[エラー表示・disabled 解除]
    G -->|OK| H([DEBUG: トークンを保存])
    H --> I[トークン保存]
    I --> J([DEBUG: 画面遷移])
    J --> K[ホーム画面へ遷移]

    classDef error fill:#e53935,stroke:#b71c1c,color:#fff
    classDef action fill:#3949ab,stroke:#1a237e,color:#fff
    classDef check fill:#f9a825,stroke:#e65100,color:#fff
    classDef term fill:#2e7d32,stroke:#1b5e20,color:#fff

    class ERR1,ERR2 error
    class C,E,I action
    class EC,G check
    class A,K term
```

---

### F02 画面リンク

| リンク名 | 遷移先 |
|---|---|
| パスワードをお忘れですか？ | パスワードリセット画面（`/reset-password`） |
| サインアップ | サインアップ画面（`/sign-up`） |

## 状態管理

| 状態 | 型 | 説明 |
|---|---|---|
| `error` | `string \| null` | APIエラーメッセージ。失敗時にフォーム下部に表示する |
| `isSubmitting` | `boolean` | 送信中フラグ。true の間、フィールド・ボタン・リンクを disabled にする |

## API

| Method | Path | 説明 |
|---|---|---|
| POST | `/api/v1/auth/signin` | メールアドレスとパスワードでサインインする |

## 遷移元・遷移先

| 種別 | 画面 | URL |
|---|---|---|
| 遷移元 | サインアップ画面 | `/sign-up` |
| 遷移元 | パスワードリセット画面 | `/reset-password` |
| 遷移先（サインイン成功時） | ホーム画面 | `/` |
| 遷移先（パスワードリセットリンク） | パスワードリセット画面 | `/reset-password` |
| 遷移先（サインアップリンク） | サインアップ画面 | `/sign-up` |

## 関連ファイル

| 種別 | パス |
|---|---|
| ページコンポーネント | `frontend/src/pages/auth/SignIn/index.tsx` |
| フォームロジック | `frontend/src/pages/auth/SignIn/useSignIn.ts` |
| APIクライアント | `frontend/src/lib/api/auth.ts` |
| トークン管理 | `frontend/src/lib/auth.ts` |

## 関連ドキュメント

### API仕様書

| ID | 説明 | ファイル |
|---|---|---|
| API-AUTH-03 | サインイン | `docs/api/AUTH/API-AUTH-03.md` |

### テスト仕様書

| ID | 説明 | ファイル |
|---|---|---|
| SCR-AUTH-01 | サインイン画面のフックテスト | `docs/tests/screen/logic/AUTH/SCR-AUTH-01.md` |
