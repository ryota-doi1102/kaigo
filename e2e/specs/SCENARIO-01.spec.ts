import { expect, test } from "@playwright/test";
import { uniqueEmail, VALID_PASSWORD } from "../fixtures/user";
import { SignInPage } from "../pages/SignInPage";
import { SignUpPage } from "../pages/SignUpPage";

// 対象シナリオ: サインアップからサインインまで
// 仕様書: docs/tests/scenario/SCENARIO-01.md
// モックは使わず、frontend・backend・DB をすべて起動した状態で実行する。

test.describe("SCENARIO-01 サインアップからサインインまで", () => {
	test.describe("正常フロー（001〜099）", () => {
		test("TC-001: サインアップしたアカウントでサインインし、保護ルートへ到達できる", async ({
			page,
		}) => {
			const email = uniqueEmail();
			const signUpPage = new SignUpPage(page);
			const signInPage = new SignInPage(page);

			// サインアップ（成功するとサインイン画面へ遷移する）
			await signUpPage.goto();
			await signUpPage.signUp(email, VALID_PASSWORD, "一般");
			await expect(page).toHaveURL("/sign-in");

			// 登録したアカウントでサインインし、保護ルートへ到達する
			await signInPage.signIn(email, VALID_PASSWORD);
			await expect(page).toHaveURL("/");
		});
	});

	test.describe("異常フロー（100〜199）", () => {
		test("TC-101: 未認証で保護ルートへ直接アクセスするとサインイン画面へリダイレクトされる", async ({
			page,
		}) => {
			await page.goto("/");

			await expect(page).toHaveURL("/sign-in");
		});
	});
});
