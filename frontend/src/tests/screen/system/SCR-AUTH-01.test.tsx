import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import { SignInPage } from "@/pages/auth/SignIn";

// 対象画面: SignInPage（frontend/src/pages/auth/SignIn/index.tsx）
// 仕様書: docs/tests/screen/system/AUTH/SCR-AUTH-01.md

const navigate = vi.fn();

vi.mock("@/lib/api/auth");
vi.mock("@/lib/auth");
vi.mock("react-router-dom", async () => ({
	...(await vi.importActual<typeof import("react-router-dom")>("react-router-dom")),
	useNavigate: () => navigate,
}));

const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";

/** 有効な入力でフォームを埋める */
const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
	await user.type(screen.getByLabelText(/メールアドレス/, { selector: "input" }), VALID_EMAIL);
	await user.type(screen.getByLabelText(/^パスワード/, { selector: "input" }), VALID_PASSWORD);
};

/** Link が Router コンテキストを必要とするため MemoryRouter でラップする */
const renderPage = () => render(<SignInPage />, { wrapper: MemoryRouter });

const submitButton = () => screen.getByRole("button", { name: "サインイン" });

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(authApi.signin).mockResolvedValue({
		accessToken: "access-token",
		refreshToken: "refresh-token",
	});
});

describe("SCR-AUTH-01 サインイン画面", () => {
	describe("初期表示（001〜099）", () => {
		it("TC-001: メールアドレス・パスワードの入力欄が表示される", () => {
			renderPage();

			expect(screen.getByLabelText(/メールアドレス/, { selector: "input" })).toBeInTheDocument();
			expect(screen.getByLabelText(/^パスワード/, { selector: "input" })).toBeInTheDocument();
		});

		it("TC-002: サインインボタンが表示され、活性である", () => {
			renderPage();

			expect(submitButton()).toBeEnabled();
		});

		it("TC-003: パスワードリセット・サインアップへのリンクが表示される", () => {
			renderPage();

			expect(screen.getByRole("link", { name: "パスワードをお忘れですか？" })).toBeInTheDocument();
			expect(screen.getByRole("link", { name: "サインアップ" })).toBeInTheDocument();
		});

		it("TC-004: 入力欄が空の状態で表示される", () => {
			renderPage();

			expect(screen.getByLabelText(/メールアドレス/, { selector: "input" })).toHaveValue("");
			expect(screen.getByLabelText(/^パスワード/, { selector: "input" })).toHaveValue("");
		});

		it("TC-005: エラーメッセージは表示されていない", () => {
			renderPage();

			expect(screen.queryByTestId("form-error")).not.toBeInTheDocument();
		});
	});

	describe("入力・操作（100〜199）", () => {
		it("TC-101: 送信中は入力欄とサインインボタンが disabled になる", async () => {
			const user = userEvent.setup();
			// API を保留させて送信中の状態を作る
			let resolveSignin: (v: { accessToken: string; refreshToken: string }) => void = () => {};
			vi.mocked(authApi.signin).mockReturnValueOnce(
				new Promise((resolve) => {
					resolveSignin = resolve;
				}),
			);
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await waitFor(() => expect(submitButton()).toBeDisabled());
			expect(screen.getByLabelText(/メールアドレス/, { selector: "input" })).toBeDisabled();
			expect(screen.getByLabelText(/^パスワード/, { selector: "input" })).toBeDisabled();

			resolveSignin({ accessToken: "a", refreshToken: "r" });
		});

		it("TC-102: 送信中はリンクが操作不可（aria-disabled）になる", async () => {
			const user = userEvent.setup();
			let resolveSignin: (v: { accessToken: string; refreshToken: string }) => void = () => {};
			vi.mocked(authApi.signin).mockReturnValueOnce(
				new Promise((resolve) => {
					resolveSignin = resolve;
				}),
			);
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await waitFor(() =>
				expect(screen.getByRole("link", { name: "サインアップ" })).toHaveAttribute(
					"aria-disabled",
					"true",
				),
			);

			resolveSignin({ accessToken: "a", refreshToken: "r" });
		});
	});

	describe("バリデーションエラーの表示（200〜299）", () => {
		it("TC-201: 未入力で送信するとメールアドレスのエラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			expect(await screen.findByText("メールアドレスは必須項目です")).toBeInTheDocument();
		});

		it("TC-202: 未入力で送信するとパスワードのエラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			expect(await screen.findByText("パスワードは必須項目です")).toBeInTheDocument();
		});

		it("TC-203: バリデーションエラー時は API を呼び出さない", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(submitButton());

			await screen.findByText("メールアドレスは必須項目です");
			expect(authApi.signin).not.toHaveBeenCalled();
		});
	});

	describe("API 成功時の表示・遷移（300〜399）", () => {
		it("TC-301: サインインに成功するとホーム画面へ遷移する", async () => {
			const user = userEvent.setup();
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await waitFor(() => expect(navigate).toHaveBeenCalledWith("/"));
		});
	});

	describe("API 失敗時の表示（400〜499）", () => {
		it("TC-401: API がエラーを返すとフォーム下部にエラーメッセージが表示される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.signin).mockRejectedValueOnce(
				new Error("メールアドレスまたはパスワードが正しくありません"),
			);
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			expect(
				await screen.findByText("メールアドレスまたはパスワードが正しくありません"),
			).toBeInTheDocument();
		});

		it("TC-402: API がエラーを返すと disabled が解除される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.signin).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await screen.findByText("エラーメッセージ");
			expect(submitButton()).toBeEnabled();
			expect(screen.getByLabelText(/メールアドレス/, { selector: "input" })).toBeEnabled();
		});

		it("TC-403: API がエラーを返すと画面遷移しない", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.signin).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await fillForm(user);

			await user.click(submitButton());

			await screen.findByText("エラーメッセージ");
			expect(navigate).not.toHaveBeenCalled();
		});
	});
});
