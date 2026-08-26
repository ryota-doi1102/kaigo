# テスト仕様書 - SCR-AUTH-02 サインアップ画面

## 対象

| 項目 | 内容 |
|---|---|
| ID | SCR-AUTH-02 |
| 画面 | サインアップ |
| パス | /sign-up |
| スキーマ | `frontend/src/pages/auth/SignUp/useSignUp.ts` `signUpSchema` |
| フック | `frontend/src/pages/auth/SignUp/useSignUp.ts` |
| テストコード | `frontend/src/tests/screen/logic/SCR-AUTH-02.test.ts` |

## テストケース一覧

### 必須チェック（001〜099）

#### email（メールアドレス）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-001 | `email` を省略する | invalid / メールアドレスを入力してください |
| TC-002 | `email` に空文字 `""` を指定する | invalid / メールアドレスを入力してください |
| TC-003 | `email` に `null` を指定する | invalid（型エラー） |

#### password（パスワード）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-004 | `password` を省略する | invalid / パスワードを入力してください |
| TC-005 | `password` に空文字 `""` を指定する | invalid / パスワードを入力してください |
| TC-006 | `password` に `null` を指定する | invalid（型エラー） |

#### confirmPassword（パスワード確認）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-007 | `confirmPassword` を省略する | invalid / パスワードを再入力してください |
| TC-008 | `confirmPassword` に空文字 `""` を指定する | invalid / パスワードを再入力してください |
| TC-009 | `confirmPassword` に `null` を指定する | invalid（型エラー） |

#### role（権限）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-010 | `role` を省略する | invalid / 権限を選択してください |
| TC-011 | `role` に `null` を指定する | invalid（型エラー） |

---

### 形式・制約チェック（100〜499）

#### email（メールアドレス）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-101 | `email` にメール形式以外の文字列 `"invalid"` を指定する | invalid / 有効なメールアドレスを入力してください |
| TC-102 | `email` に 256 文字の文字列を指定する | invalid / メールアドレスは255文字以内で入力してください |

#### password（パスワード）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-110 | `password` に 7 文字（`"Abcd123"`）を指定する | invalid / パスワードは8文字以上で入力してください |
| TC-111 | `password` に 256 文字の文字列を指定する | invalid / パスワードは255文字以内で入力してください |
| TC-112 | `password` に小文字のみ（`"abcdefgh"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-113 | `password` に大文字のみ（`"ABCDEFGH"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-114 | `password` に数字のみ（`"12345678"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-115 | `password` に大文字・小文字のみ（`"ABCDefgh"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-116 | `password` に大文字・数字のみ（`"ABCD1234"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |
| TC-117 | `password` に小文字・数字のみ（`"abcd1234"`）を指定する | invalid / 半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください |

#### confirmPassword（パスワード確認）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-120 | `confirmPassword` が `password` と異なる値を指定する | invalid / パスワードが一致しません |

#### role（権限）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-130 | `role` に `ADMIN` / `MEMBER` 以外の文字列（例: `"guest"`）を指定する | invalid / 権限の値が正しくありません |

---

### 正常系バリエーション（500〜599）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-501 | 有効なメールアドレス・パスワード・一致するパスワード確認・`role: "MEMBER"` を指定する | valid |
| TC-502 | `email` に 255 文字以内の有効なメールアドレスを指定する | valid |
| TC-503 | `password` に 8 文字（`"Abcde12f"`）を指定する | valid |
| TC-504 | `password` に 255 文字の有効な文字列を指定する | valid |
| TC-505 | `role` に `"MEMBER"` を指定する | valid |
| TC-506 | `role` に `"ADMIN"` を指定する | valid |

---

### API 変換（600〜699）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-601 | 有効なデータで送信する | `requestSignup(email)` が正しい引数で呼ばれる |
| TC-602 | `requestSignup` 成功後 | `signup(token, email, password, role)` が正しい引数で呼ばれる |
| TC-603 | 送信成功後 | `navigate("/sign-in")` が呼ばれる |
| TC-604 | `role: "MEMBER"` で送信する | `signup` の第4引数が `"MEMBER"` になる |
| TC-605 | `role: "ADMIN"` で送信する | `signup` の第4引数が `"ADMIN"` になる |

---

### API エラー処理（700〜799）

| テストケースID | テスト内容 | 期待するテスト結果 |
|---|---|---|
| TC-701 | `requestSignup` が `Error("エラーメッセージ")` をスローする | `error` に `"エラーメッセージ"` が設定される |
| TC-702 | `signup` が `Error("エラーメッセージ")` をスローする | `error` に `"エラーメッセージ"` が設定される |
| TC-703 | `requestSignup` が `Error` インスタンス以外をスローする | `error` に `"サインアップに失敗しました"` が設定される |
