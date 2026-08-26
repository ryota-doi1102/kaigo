import { passwordResetRequestSchema } from "@shared/schemas/auth";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import { resetFormSchema, useResetPassword } from "@/pages/auth/ResetPassword/useResetPassword";

const mockNavigate = vi.fn();

vi.mock("@/lib/api/auth");
vi.mock("react-router-dom", () => ({
	useNavigate: () => mockNavigate,
}));

const VALID_DATA_REQUEST = { email: "test@example.com" };
const VALID_DATA_RESET = { password: "Password123", confirmPassword: "Password123" };

// =============================================================================
// passwordResetRequestSchema（リクエストフォーム）
// =============================================================================

describe("SCR-AUTH-03 passwordResetRequestSchema", () => {
	describe("必須チェック（001〜099）", () => {
		describe("email", () => {
			it("TC-001: email を省略すると invalid になる", () => {
				const result = passwordResetRequestSchema.safeParse({});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスを入力してください");
			});

			it("TC-002: email に空文字を指定すると invalid になる", () => {
				const result = passwordResetRequestSchema.safeParse({ email: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスを入力してください");
			});

			it("TC-003: email に null を指定すると invalid になる", () => {
				const result = passwordResetRequestSchema.safeParse({ email: null });
				expect(result.success).toBe(false);
			});
		});
	});

	describe("形式・制約チェック（100〜199）", () => {
		describe("email", () => {
			it("TC-101: email にメール形式以外を指定すると invalid になる", () => {
				const result = passwordResetRequestSchema.safeParse({ email: "invalid" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("有効なメールアドレスを入力してください");
			});

			it("TC-102: email に 256 文字を指定すると invalid になる", () => {
				const longEmail = `${"a".repeat(244)}@example.com`; // 256 chars
				const result = passwordResetRequestSchema.safeParse({ email: longEmail });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"メールアドレスは255文字以内で入力してください",
				);
			});
		});
	});

	describe("正常系バリエーション（500〜509）", () => {
		it("TC-501: 有効なメールアドレスを指定すると valid になる", () => {
			const result = passwordResetRequestSchema.safeParse(VALID_DATA_REQUEST);
			expect(result.success).toBe(true);
		});
	});
});

// =============================================================================
// resetFormSchema（リセットフォーム）
// =============================================================================

describe("SCR-AUTH-03 resetFormSchema", () => {
	describe("必須チェック（010〜029）", () => {
		describe("password", () => {
			it("TC-010: password を省略すると invalid になる", () => {
				const { password: _p, ...data } = VALID_DATA_RESET;
				const result = resetFormSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを入力してください");
			});

			it("TC-011: password に空文字を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "",
					confirmPassword: "",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを入力してください");
			});

			it("TC-012: password に null を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({ ...VALID_DATA_RESET, password: null });
				expect(result.success).toBe(false);
			});
		});

		describe("confirmPassword", () => {
			it("TC-013: confirmPassword を省略すると invalid になる", () => {
				const { confirmPassword: _c, ...data } = VALID_DATA_RESET;
				const result = resetFormSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを再入力してください");
			});

			it("TC-014: confirmPassword に空文字を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({ ...VALID_DATA_RESET, confirmPassword: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを再入力してください");
			});

			it("TC-015: confirmPassword に null を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({ ...VALID_DATA_RESET, confirmPassword: null });
				expect(result.success).toBe(false);
			});
		});
	});

	describe("形式・制約チェック（200〜299）", () => {
		describe("password", () => {
			it("TC-200: password に 7 文字（Abcd123）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "Abcd123",
					confirmPassword: "Abcd123",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは8文字以上で入力してください");
			});

			it("TC-201: password に 256 文字を指定すると invalid になる", () => {
				const longPassword = `Aa1${"b".repeat(253)}`; // 256 chars
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: longPassword,
					confirmPassword: longPassword,
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは255文字以内で入力してください");
			});

			it("TC-202: password に小文字のみ（abcdefgh）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "abcdefgh",
					confirmPassword: "abcdefgh",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-203: password に大文字のみ（ABCDEFGH）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "ABCDEFGH",
					confirmPassword: "ABCDEFGH",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-204: password に数字のみ（12345678）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "12345678",
					confirmPassword: "12345678",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-205: password に大文字・小文字のみ（ABCDefgh）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "ABCDefgh",
					confirmPassword: "ABCDefgh",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-206: password に大文字・数字のみ（ABCD1234）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "ABCD1234",
					confirmPassword: "ABCD1234",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-207: password に小文字・数字のみ（abcd1234）を指定すると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					password: "abcd1234",
					confirmPassword: "abcd1234",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});
		});

		describe("confirmPassword", () => {
			it("TC-210: confirmPassword が password と異なると invalid になる", () => {
				const result = resetFormSchema.safeParse({
					...VALID_DATA_RESET,
					confirmPassword: "DifferentPass1",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードが一致しません");
			});
		});
	});

	describe("正常系バリエーション（510〜519）", () => {
		it("TC-510: 有効なパスワードと一致するパスワード確認を指定すると valid になる", () => {
			const result = resetFormSchema.safeParse(VALID_DATA_RESET);
			expect(result.success).toBe(true);
		});

		it("TC-511: password に 8 文字（Abcde12f）を指定すると valid になる", () => {
			const result = resetFormSchema.safeParse({
				...VALID_DATA_RESET,
				password: "Abcde12f",
				confirmPassword: "Abcde12f",
			});
			expect(result.success).toBe(true);
		});

		it("TC-512: password に 255 文字の有効な文字列を指定すると valid になる", () => {
			const longPassword = `Aa1${"b".repeat(252)}`; // 255 chars
			const result = resetFormSchema.safeParse({
				...VALID_DATA_RESET,
				password: longPassword,
				confirmPassword: longPassword,
			});
			expect(result.success).toBe(true);
		});
	});
});

// =============================================================================
// useResetPassword（フック）
// =============================================================================

describe("SCR-AUTH-03 useResetPassword", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(authApi.requestPasswordReset).mockResolvedValue({ token: "test-token" });
		vi.mocked(authApi.resetPassword).mockResolvedValue(undefined);
	});

	// -------------------------------------------------------------------------
	// リクエストフォーム API 変換（600〜609）
	// -------------------------------------------------------------------------

	describe("リクエストフォーム API 変換（600〜609）", () => {
		it("TC-601: 有効なメールアドレスで送信すると requestPasswordReset が正しい引数で呼ばれる", async () => {
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			expect(authApi.requestPasswordReset).toHaveBeenCalledWith(VALID_DATA_REQUEST.email);
		});

		it("TC-602: 送信成功後に step が reset になる", async () => {
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			expect(result.current.step).toBe("reset");
		});
	});

	// -------------------------------------------------------------------------
	// リクエストフォーム API エラー処理（700〜709）
	// -------------------------------------------------------------------------

	describe("リクエストフォーム API エラー処理（700〜709）", () => {
		it("TC-701: requestPasswordReset が Error をスローすると error にメッセージがセットされる", async () => {
			vi.mocked(authApi.requestPasswordReset).mockRejectedValueOnce(new Error("エラーメッセージ"));
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			expect(result.current.error).toBe("エラーメッセージ");
		});

		it("TC-702: requestPasswordReset が Error インスタンス以外をスローすると error に「リクエストに失敗しました」がセットされる", async () => {
			vi.mocked(authApi.requestPasswordReset).mockRejectedValueOnce("文字列エラー");
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			expect(result.current.error).toBe("リクエストに失敗しました");
		});
	});

	// -------------------------------------------------------------------------
	// リセットフォーム API 変換（610〜619）
	// -------------------------------------------------------------------------

	describe("リセットフォーム API 変換（610〜619）", () => {
		it("TC-610: resetToken がある状態で送信すると resetPassword が正しい引数で呼ばれる", async () => {
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			await act(async () => {
				await result.current.onResetSubmit(VALID_DATA_RESET);
			});

			expect(authApi.resetPassword).toHaveBeenCalledWith("test-token", VALID_DATA_RESET.password);
		});

		it("TC-611: 送信成功後に navigate が /sign-in へ呼ばれる", async () => {
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			await act(async () => {
				await result.current.onResetSubmit(VALID_DATA_RESET);
			});

			expect(mockNavigate).toHaveBeenCalledWith("/sign-in");
		});

		it("TC-612: resetToken が null の状態で送信すると resetPassword が呼ばれない", async () => {
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onResetSubmit(VALID_DATA_RESET);
			});

			expect(authApi.resetPassword).not.toHaveBeenCalled();
		});
	});

	// -------------------------------------------------------------------------
	// リセットフォーム API エラー処理（710〜719）
	// -------------------------------------------------------------------------

	describe("リセットフォーム API エラー処理（710〜719）", () => {
		it("TC-710: resetPassword が Error をスローすると error にメッセージがセットされる", async () => {
			vi.mocked(authApi.resetPassword).mockRejectedValueOnce(new Error("エラーメッセージ"));
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			await act(async () => {
				await result.current.onResetSubmit(VALID_DATA_RESET);
			});

			expect(result.current.error).toBe("エラーメッセージ");
		});

		it("TC-711: resetPassword が Error インスタンス以外をスローすると error に「パスワードリセットに失敗しました」がセットされる", async () => {
			vi.mocked(authApi.resetPassword).mockRejectedValueOnce("文字列エラー");
			const { result } = renderHook(() => useResetPassword());

			await act(async () => {
				await result.current.onRequestSubmit(VALID_DATA_REQUEST);
			});

			await act(async () => {
				await result.current.onResetSubmit(VALID_DATA_RESET);
			});

			expect(result.current.error).toBe("パスワードリセットに失敗しました");
		});
	});
});
