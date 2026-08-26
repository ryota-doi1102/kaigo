import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import { SignUpPage } from "@/pages/auth/SignUp";

// 対象画面: SignUpPage（frontend/src/pages/auth/SignUp/index.tsx）
// 仕様書: docs/tests/screen/system/AUTH/SCR-AUTH-02.md

const navigate = vi.fn();

vi.mock("@/lib/api/auth");
vi.mock("@/lib/auth");
vi.mock("react-router-dom", async () => ({
	...(await vi.importActual<typeof import("react-router-dom")>("react-router-dom")),
	useNavigate: () => navigate,
}));

const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";

/** ラベルは必須マーク "*" を含むため、アンカー付き正規表現で入力欄を特定する */
const emailInput = () => screen.getByLabelText(/^メールアドレス/, { selector: "input" });
const passwordInput = () => screen.getByLabelText(/^パスワード\*/, { selector: "input" });
const confirmInput = () => screen.getByLabelText(/^パスワード（確認）/, { selector: "input" });
const submitButton = () => screen.getByRole("button", { name: "サインアップ" });

/** Link が Router コンテキストを必要とするため MemoryRouter でラップする */
const renderPage = () => render(<SignUpPage />, { wrapper: MemoryRouter });

/** 権限セレクトから指定のラベルを選ぶ */
const selectRole = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
	await user.click(screen.getByRole("combobox"));
	await user.click(await screen.findByRole("option", { name: label }));
};

/** 有効な入力でフォームを埋める */
const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
	await user.type(emailInput(), VALID_EMAIL);
	await user.type(passwordInput(), VALID_PASSWORD);
	await user.type(confirmInput(), VALID_PASSWORD);
	await selectRole(user, "一般");
};

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(authApi.requestSignup).mockResolvedValue({ token: "signup-token" });
	vi.mocked(authApi.signup).mockResolvedValue({ accessToken: "access-token" });
});

describe("SCR-AUTH-02 サインアップ画面", () => {
	describe("初期表示（001〜099）", () => {
		it("TC-001: メールアドレス・パスワード・パスワード（確認）の入力欄が表示される", () => {
			renderPage();

			expect(emailInput()).toBeInTheDocument();
			expect(passwordInput()).toBeInTheDocument();
			expect(confirmInput()).toBeInTheDocument();
		});

		it("TC-002: 権限セレクトがプレースホルダ付きで表示される", () => {
			renderPage();

			expect(screen.getByRole("combobox")).toHaveTextContent("権限を選択してください");
		});

		it("TC-003: サインアップボタンが表示され、活性である", () => {
			renderPage();

			expect(submitButton()).toBeEnabled();
		});

		it("TC-004: サインインへのリンクが表示される", () => {
			renderPage();

			expect(screen.getByRole("link", { name: "サインイン" })).toBeInTheDocument();
		});

		it("TC-005: エラーメッセージは表示されていない", () => {
			renderPage();

			expect(screen.queryByTestId("form-error")).not.toBeInTheDocument();
		});
	});

	describe("入力・操作（100〜199）", () => {
		it("TC-101: 送信中は入力欄とサインアップボタンが disabled になる", async () => {
			const user = userEvent.setup();
			let resolveRequest: (v: { token: string }) => void = () => {};
			vi.mocked(authApi.requestSignup).mockReturnValueOnce(
				new Promise((resolve) => {
					resolveRequest = resolve;
				}),
			);
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await waitFor(() => expect(submitButton()).toBeDisabled());
			expect(emailInput()).toBeDisabled();
			expect(passwordInput()).toBeDisabled();

			resolveRequest({ token: "signup-token" });
		});
	});

	describe("バリデーションエラーの表示（200〜299）", () => {
		it("TC-201: 未入力で送信するとメールアドレスのエラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			expect(await screen.findByText("メールアドレスを入力してください")).toBeInTheDocument();
		});

		it("TC-202: 未入力で送信するとパスワードのエラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			expect(await screen.findByText("パスワードを入力してください")).toBeInTheDocument();
		});

		it("TC-203: 未入力で送信すると権限のエラーがセレクトの外側に表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			// 同じ文言がセレクトのプレースホルダにもあるため、
			// コンボボックスの外側（＝フィールド直下のエラー領域）に出ていることを確認する
			const messages = await screen.findAllByText("権限を選択してください");
			expect(messages.filter((el) => el.closest('[role="combobox"]') === null)).toHaveLength(1);
		});

		it("TC-204: パスワードが一致しない場合エラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();
			await user.type(emailInput(), VALID_EMAIL);
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), "Different123");
			await selectRole(user, "一般");

			await user.click(submitButton());

			expect(await screen.findByText("パスワードが一致しません")).toBeInTheDocument();
		});

		it("TC-205: バリデーションエラー時は API を呼び出さない", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			await screen.findByText("メールアドレスを入力してください");
			expect(authApi.requestSignup).not.toHaveBeenCalled();
		});
	});

	describe("API 成功時の表示・遷移（300〜399）", () => {
		it("TC-301: サインアップに成功するとサインイン画面へ遷移する", async () => {
			const user = userEvent.setup();
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await waitFor(() => expect(navigate).toHaveBeenCalledWith("/sign-in"));
		});
	});

	describe("API 失敗時の表示（400〜499）", () => {
		it("TC-401: トークン発行 API がエラーを返すとエラーメッセージが表示される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.requestSignup).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			expect(await screen.findByText("エラーメッセージ")).toBeInTheDocument();
		});

		it("TC-402: サインアップ API がエラーを返すとエラーメッセージが表示される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.signup).mockRejectedValueOnce(new Error("登録に失敗しました"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			expect(await screen.findByText("登録に失敗しました")).toBeInTheDocument();
		});

		it("TC-403: API がエラーを返すと disabled が解除される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.requestSignup).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await screen.findByText("エラーメッセージ");
			expect(submitButton()).toBeEnabled();
			expect(emailInput()).toBeEnabled();
		});

		it("TC-404: API がエラーを返すと画面遷移しない", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.requestSignup).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await screen.findByText("エラーメッセージ");
			expect(navigate).not.toHaveBeenCalled();
		});
	});
});
