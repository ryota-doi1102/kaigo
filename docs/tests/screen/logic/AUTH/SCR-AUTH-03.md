# テスト仕様書 - SCR-AUTH-03 パスワードリセット画面

## 対象

| 項目 | 内容 |
|---|---|
| ID | SCR-AUTH-03 |
| 画面 | パスワードリセット |
| パス | /reset-password |
| スキーマ（リクエストフォーム） | `shared/schemas/auth.ts` `passwordResetRequestSchema` |
| スキーマ（リセットフォーム） | `frontend/src/pages/auth/ResetPassword/useResetPassword.ts` `resetFormSchema` |
| フック | `frontend/src/pages/auth/ResetPassword/useResetPassword.ts` |
| テストコード | `frontend/src/tests/screen/logic/SCR-AUTH-03.test.ts` |

## テストケース一覧

> リクエストフォーム（step = `"request"`）とリセットフォーム（step = `"reset"`）を分けて記載する。

---

## リクエストフォーム

### 必須チェック（001〜099）

#### email（メールアドレス）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `email` を省略する | invalid / メールアドレスを入力してください |
| TC-002 | `email` に空文字 `""` を指定する | invalid / メールアドレスを入力してください |
| TC-003 | `email` に `null` を指定する | invalid（型エラー） |

---

### 形式・制約チェック（100〜199）

#### email（メールアドレス）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `email` にメール形式以外の文字列 `"invalid"` を指定する | invalid / 有効なメールアドレスを入力してください |
| TC-102 | `email` に 256 文字の文字列を指定する | invalid / メールアドレスは255文字以内で入力してください |

---

### 正常系バリエーション（500〜509）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | 有効なメールアドレスを指定する | valid |

---

### API 変換（600〜609）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-601 | 有効なメールアドレスで送信する | `requestPasswordReset(email)` が正しい引数で呼ばれる |
| TC-602 | 送信成功後 | `resetToken` が設定され `step` が `"reset"` になる |

---

### API エラー処理（700〜709）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-701 | `requestPasswordReset` が `Error("エラーメッセージ")` をスローする | `error` に `"エラーメッセージ"` が設定される |
| TC-702 | `requestPasswordReset` が `Error` インスタンス以外をスローする | `error` に `"リクエストに失敗しました"` が設定される |

---

## リセットフォーム

### 必須チェック（010〜029）

#### password（パスワード）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-010 | `password` を省略する | invalid / パスワードを入力してください |
| TC-011 | `password` に空文字 `""` を指定する | invalid / パスワードを入力してください |
| TC-012 | `password` に `null` を指定する | invalid（型エラー） |

#### confirmPassword（パスワード確認）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-013 | `confirmPassword` を省略する | invalid / パスワードを再入力してください |
| TC-014 | `confirmPassword` に空文字 `""` を指定する | invalid / パスワードを再入力してください |
| TC-015 | `confirmPassword` に `null` を指定する | invalid（型エラー） |

---

### 形式・制約チェック（200〜299）

#### password（パスワード）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-200 | `password` に 7 文字（`"Abcd123"`）を指定する | invalid / パスワードは8文字以上で入力してください |
| TC-201 | `password` に 256 文字の文字列を指定する | invalid / パスワードは255文字以内で入力してください |
| TC-202 | `password` に小文字のみ（`"abcdefgh"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-203 | `password` に大文字のみ（`"ABCDEFGH"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-204 | `password` に数字のみ（`"12345678"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-205 | `password` に大文字・小文字のみ（`"ABCDefgh"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-206 | `password` に大文字・数字のみ（`"ABCD1234"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-207 | `password` に小文字・数字のみ（`"abcd1234"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |

#### confirmPassword（パスワード確認）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-210 | `confirmPassword` が `password` と異なる値を指定する | invalid / パスワードが一致しません |

---

### 正常系バリエーション（510〜519）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-510 | 有効なパスワードと一致するパスワード確認を指定する | valid |
| TC-511 | `password` に 8 文字（`"Abcde12f"`）を指定する | valid |
| TC-512 | `password` に 255 文字の有効な文字列を指定する | valid |

---

### API 変換（610〜619）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-610 | `resetToken` がある状態で有効なデータを送信する | `resetPassword(resetToken, password)` が正しい引数で呼ばれる |
| TC-611 | 送信成功後 | `navigate("/sign-in")` が呼ばれる |
| TC-612 | `resetToken` が `null` の状態で送信する | `resetPassword` が呼ばれない |

---

### API エラー処理（710〜719）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-710 | `resetPassword` が `Error("エラーメッセージ")` をスローする | `error` に `"エラーメッセージ"` が設定される |
| TC-711 | `resetPassword` が `Error` インスタンス以外をスローする | `error` に `"パスワードリセットに失敗しました"` が設定される |
