import type { Page } from "@playwright/test";

/**
 * サインイン画面（SCR-AUTH-01）の Page Object。
 * 必須マーク `*` は aria-hidden のためアクセシブル名には含まれない。
 * パスワード表示トグル（button）と衝突しないよう textbox ロールで取得する。
 */
export class SignInPage {
	constructor(private readonly page: Page) {}

	async goto(): Promise<void> {
		await this.page.goto("/sign-in");
	}

	/** メールアドレスとパスワードを入力してサインインする */
	async signIn(email: string, password: string): Promise<void> {
		await this.page.getByRole("textbox", { name: "メールアドレス" }).fill(email);
		await this.page.getByRole("textbox", { name: "パスワード", exact: true }).fill(password);
		await this.page.getByRole("button", { name: "サインイン" }).click();
	}
}
