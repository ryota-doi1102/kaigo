import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import { ResetPasswordPage } from "@/pages/auth/ResetPassword";

// 対象画面: ResetPasswordPage（frontend/src/pages/auth/ResetPassword/index.tsx）
// 仕様書: docs/tests/screen/system/AUTH/SCR-AUTH-03.md
// 本画面はリクエストステップ／リセットステップの2段構成。TC はステップごとにサブ範囲を分ける。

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
const requestButton = () => screen.getByRole("button", { name: "リセットトークンを発行" });
const resetButton = () => screen.getByRole("button", { name: "パスワードをリセット" });

/** Link が Router コンテキストを必要とするため MemoryRouter でラップする */
const renderPage = () => render(<ResetPasswordPage />, { wrapper: MemoryRouter });

/** リクエストステップを通過してリセットステップまで進める */
const goToResetStep = async (user: ReturnType<typeof userEvent.setup>) => {
	renderPage();
	await user.type(emailInput(), VALID_EMAIL);
	await user.click(requestButton());
	await screen.findByRole("button", { name: "パスワードをリセット" });
};

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(authApi.requestPasswordReset).mockResolvedValue({ token: "reset-token" });
	vi.mocked(authApi.resetPassword).mockResolvedValue(undefined);
});

describe("SCR-AUTH-03 パスワードリセット画面", () => {
	describe("初期表示 - リクエストステップ（001〜009）", () => {
		it("TC-001: メールアドレスの入力欄が表示される", () => {
			renderPage();

			expect(emailInput()).toBeInTheDocument();
		});

		it("TC-002: リセットトークンを発行ボタンが表示され、活性である", () => {
			renderPage();

			expect(requestButton()).toBeEnabled();
		});

		it("TC-003: サインインへ戻るリンクが表示される", () => {
			renderPage();

			expect(screen.getByRole("link", { name: "サインインへ戻る" })).toBeInTheDocument();
		});

		it("TC-004: エラーメッセージは表示されていない", () => {
			renderPage();

			expect(screen.queryByTestId("form-error")).not.toBeInTheDocument();
		});
	});

	describe("初期表示 - リセットステップ（010〜019）", () => {
		it("TC-010: パスワード・パスワード（確認）の入力欄が表示される", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);

			expect(passwordInput()).toBeInTheDocument();
			expect(confirmInput()).toBeInTheDocument();
		});

		it("TC-011: メールアドレスの入力に戻るボタンが表示される", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);

			expect(
				screen.getByRole("button", { name: "メールアドレスの入力に戻る" }),
			).toBeInTheDocument();
		});
	});

	describe("入力・操作 - リクエストステップ（100〜109）", () => {
		it("TC-101: 送信中は入力欄と発行ボタンが disabled になる", async () => {
			const user = userEvent.setup();
			let resolveRequest: (v: { token: string }) => void = () => {};
			vi.mocked(authApi.requestPasswordReset).mockReturnValueOnce(
				new Promise((resolve) => {
					resolveRequest = resolve;
				}),
			);
			renderPage();
			await user.type(emailInput(), VALID_EMAIL);

			await user.click(requestButton());

			await waitFor(() => expect(requestButton()).toBeDisabled());
			expect(emailInput()).toBeDisabled();

			resolveRequest({ token: "reset-token" });
		});
	});

	describe("入力・操作 - リセットステップ（110〜119）", () => {
		it("TC-110: 送信中は入力欄とリセットボタンが disabled になる", async () => {
			const user = userEvent.setup();
			let resolveReset: (v: undefined) => void = () => {};
			await goToResetStep(user);
			vi.mocked(authApi.resetPassword).mockReturnValueOnce(
				new Promise((resolve) => {
					resolveReset = resolve;
				}),
			);
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), VALID_PASSWORD);

			await user.click(resetButton());

			await waitFor(() => expect(resetButton()).toBeDisabled());
			expect(passwordInput()).toBeDisabled();

			resolveReset(undefined);
		});

		it("TC-111: メールアドレスの入力に戻るボタンでリクエストステップへ戻る", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);

			await user.click(screen.getByRole("button", { name: "メールアドレスの入力に戻る" }));

			expect(
				await screen.findByRole("button", { name: "リセットトークンを発行" }),
			).toBeInTheDocument();
		});
	});

	describe("バリデーションエラーの表示 - リクエストステップ（200〜209）", () => {
		it("TC-201: 未入力で送信するとメールアドレスのエラーが表示される", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(requestButton());

			expect(await screen.findByText("メールアドレスを入力してください")).toBeInTheDocument();
		});

		it("TC-202: バリデーションエラー時は API を呼び出さない", async () => {
			const user = userEvent.setup();
			renderPage();

			await user.click(requestButton());

			await screen.findByText("メールアドレスを入力してください");
			expect(authApi.requestPasswordReset).not.toHaveBeenCalled();
		});
	});

	describe("バリデーションエラーの表示 - リセットステップ（210〜219）", () => {
		it("TC-210: 未入力で送信するとパスワードのエラーが表示される", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);

			await user.click(resetButton());

			expect(await screen.findByText("パスワードを入力してください")).toBeInTheDocument();
		});

		it("TC-211: パスワードが一致しない場合エラーが表示される", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), "Different123");

			await user.click(resetButton());

			expect(await screen.findByText("パスワードが一致しません")).toBeInTheDocument();
		});
	});

	describe("API 成功時の表示・遷移（300〜399）", () => {
		it("TC-301: トークン発行に成功するとリセットステップへ切り替わる", async () => {
			const user = userEvent.setup();
			renderPage();
			await user.type(emailInput(), VALID_EMAIL);

			await user.click(requestButton());

			expect(
				await screen.findByRole("button", { name: "パスワードをリセット" }),
			).toBeInTheDocument();
		});

		it("TC-302: パスワードリセットに成功するとサインイン画面へ遷移する", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), VALID_PASSWORD);

			await user.click(resetButton());

			await waitFor(() => expect(navigate).toHaveBeenCalledWith("/sign-in"));
		});
	});

	describe("API 失敗時の表示（400〜499）", () => {
		it("TC-401: トークン発行 API がエラーを返すとエラーメッセージが表示される", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.requestPasswordReset).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await user.type(emailInput(), VALID_EMAIL);

			await user.click(requestButton());

			expect(await screen.findByText("エラーメッセージ")).toBeInTheDocument();
		});

		it("TC-402: トークン発行に失敗するとリクエストステップに留まる", async () => {
			const user = userEvent.setup();
			vi.mocked(authApi.requestPasswordReset).mockRejectedValueOnce(new Error("エラーメッセージ"));
			renderPage();
			await user.type(emailInput(), VALID_EMAIL);

			await user.click(requestButton());

			await screen.findByText("エラーメッセージ");
			expect(requestButton()).toBeEnabled();
		});

		it("TC-403: リセット API がエラーを返すとエラーメッセージが表示される", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);
			vi.mocked(authApi.resetPassword).mockRejectedValueOnce(new Error("リセットに失敗しました"));
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), VALID_PASSWORD);

			await user.click(resetButton());

			expect(await screen.findByText("リセットに失敗しました")).toBeInTheDocument();
		});

		it("TC-404: リセットに失敗すると画面遷移しない", async () => {
			const user = userEvent.setup();
			await goToResetStep(user);
			vi.mocked(authApi.resetPassword).mockRejectedValueOnce(new Error("エラーメッセージ"));
			await user.type(passwordInput(), VALID_PASSWORD);
			await user.type(confirmInput(), VALID_PASSWORD);

			await user.click(resetButton());

			await screen.findByText("エラーメッセージ");
			expect(navigate).not.toHaveBeenCalled();
		});
	});
});
