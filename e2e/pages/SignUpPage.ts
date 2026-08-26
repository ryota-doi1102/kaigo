import type { Page } from "@playwright/test";

/**
 * サインアップ画面（SCR-AUTH-02）の Page Object。
 * 必須マーク `*` は aria-hidden のためアクセシブル名には含まれない。
 * パスワード表示トグル（button）と衝突しないよう textbox ロールで取得する。
 */
export class SignUpPage {
	constructor(private readonly page: Page) {}

	async goto(): Promise<void> {
		await this.page.goto("/sign-up");
	}

	/** メールアドレス・パスワード・権限を入力してサインアップする */
	async signUp(email: string, password: string, role: "一般" | "管理者"): Promise<void> {
		await this.page.getByRole("textbox", { name: "メールアドレス" }).fill(email);
		await this.page.getByRole("textbox", { name: "パスワード", exact: true }).fill(password);
		await this.page.getByRole("textbox", { name: "パスワード（確認）" }).fill(password);

		await this.page.getByRole("combobox").click();
		await this.page.getByRole("option", { name: role }).click();

		await this.page.getByRole("button", { name: "サインアップ" }).click();
	}
}
