# シナリオテスト規約

## 概要

- 対象: 複数画面をまたぐ業務フロー
- 仕様書: `docs/tests/scenario/SCENARIO-{連番2桁}.md`
- テストコード: `e2e/specs/SCENARIO-{連番2桁}.spec.ts`
- 共通ルール: `docs/rules/common/test.md`

**モックを使わない唯一の種別。** フロントエンド・バックエンド・DB をすべて起動した状態で、Playwright により実ブラウザで操作する。

## この種別が保証すること

| 保証する | 保証しない |
|---|---|
| 複数画面をまたいで状態が引き継がれること | 個々の画面の表示詳細（→ システムテスト） |
| 全層を通した業務フローが成立すること | バリデーションの網羅（→ 画面ロジック・システムテスト） |
| 実際の認証・DB 永続化が機能すること | エラーメッセージの全パターン |

**ユニット・システムテストで担保できる範囲はシナリオに含めない。** 実行が遅く、失敗時の原因特定も難しいため、フローの成立だけを検証する。

## システムテストとの境界

- 1画面で完結すればシステムテスト
- 2画面以上をまたいで状態が引き継がれればシナリオテスト（例: サインアップ → サインイン → 投稿作成）

---

## TC 番号体系

| 範囲 | 区分 |
|---|---|
| 001〜099 | 正常フロー |
| 100〜199 | 異常フロー（途中で失敗して中断する） |
| 200〜299 | 権限・環境のバリエーション |

---

## ディレクトリ構成

```
e2e/
├── fixtures/       # テスト用データ
├── pages/          # Page Object Model
└── specs/          # テストファイル（SCENARIO-{連番2桁}.spec.ts）
```

## Page Object Model（POM）

UI 操作は Page Object に集約し、テストファイルから直接セレクターを操作しない。

```ts
// e2e/pages/SignInPage.ts
import type { Page } from "@playwright/test";

export class SignInPage {
    constructor(private page: Page) {}

    async goto() {
        await this.page.goto("/sign-in");
    }

    async signIn(email: string, password: string) {
        await this.page.getByLabel("メールアドレス").fill(email);
        await this.page.getByLabel("パスワード").fill(password);
        await this.page.getByRole("button", { name: "サインイン" }).click();
    }
}
```

```ts
// e2e/specs/SCENARIO-01.spec.ts
import { expect, test } from "@playwright/test";
import { SignInPage } from "../pages/SignInPage";

test.describe("SCENARIO-01 サインアップからサインインまで", () => {
    test.describe("正常フロー（001〜099）", () => {
        test("TC-001: 新規登録したアカウントでサインインできる", async ({ page }) => {
            const signInPage = new SignInPage(page);
            await signInPage.goto();
            await signInPage.signIn("test@example.com", "Password1");
            await expect(page).toHaveURL("/");
        });
    });
});
```

- 要素の取得はアクセシブルなクエリ（`getByRole` → `getByLabel` → `getByText`）を優先する
- テストの説明は日本語で記述し、`TC-XXX:` を先頭に付ける
- テストデータは `fixtures/` で管理する

---

## テスト実行

### 事前準備

シナリオテストは**全層が起動している必要がある**。

```bash
# 1. DB を起動（devcontainer では起動済み）
docker compose -f .devcontainer/docker-compose.yml up -d db

# 2. マイグレーションとシード
npm run db:migrate --workspace=backend
npm run db:seed --workspace=backend

# 3. フロント・バックを起動
npm run dev
```

> `playwright.config.ts` の `webServer` はフロントエンドのみを起動する。**バックエンドと DB は別途起動しておく**こと。

### 実行コマンド

```bash
npm run e2e           # 全テスト実行
npm run e2e:ui        # UI モードで実行（デバッグ向け）

# 特定ファイルのみ
npm run e2e -- e2e/specs/SCENARIO-01.spec.ts
```

---

## 注意事項

- テスト後はテストデータをクリーンアップする
- CI で自動実行する
- 実行時間が長いため、TC 数は業務フロー単位に絞る
