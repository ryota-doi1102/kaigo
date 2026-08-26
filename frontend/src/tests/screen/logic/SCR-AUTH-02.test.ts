import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import { signUpSchema, useSignUp } from "@/pages/auth/SignUp/useSignUp";

const mockNavigate = vi.fn();

vi.mock("@/lib/api/auth");
vi.mock("react-router-dom", () => ({
	useNavigate: () => mockNavigate,
}));

const VALID_DATA = {
	email: "test@example.com",
	password: "Password123",
	confirmPassword: "Password123",
	role: "MEMBER" as const,
};

describe("SCR-AUTH-02 useSignUp / signUpSchema", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(authApi.requestSignup).mockResolvedValue({ token: "test-token" });
		vi.mocked(authApi.signup).mockResolvedValue({ accessToken: "access-token" });
	});

	// -------------------------------------------------------------------------
	// 必須チェック（001〜099）
	// -------------------------------------------------------------------------

	describe("必須チェック（001〜099）", () => {
		describe("email", () => {
			it("TC-001: email を省略すると invalid になる", () => {
				const { email: _e, ...data } = VALID_DATA;
				const result = signUpSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスを入力してください");
			});

			it("TC-002: email に空文字を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, email: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスを入力してください");
			});

			it("TC-003: email に null を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, email: null });
				expect(result.success).toBe(false);
			});
		});

		describe("password", () => {
			it("TC-004: password を省略すると invalid になる", () => {
				const { password: _p, confirmPassword: _c, ...data } = VALID_DATA;
				const result = signUpSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを入力してください");
			});

			it("TC-005: password に空文字を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "",
					confirmPassword: "",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを入力してください");
			});

			it("TC-006: password に null を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, password: null });
				expect(result.success).toBe(false);
			});
		});

		describe("confirmPassword", () => {
			it("TC-007: confirmPassword を省略すると invalid になる", () => {
				const { confirmPassword: _c, ...data } = VALID_DATA;
				const result = signUpSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを再入力してください");
			});

			it("TC-008: confirmPassword に空文字を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, confirmPassword: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードを再入力してください");
			});

			it("TC-009: confirmPassword に null を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, confirmPassword: null });
				expect(result.success).toBe(false);
			});
		});

		describe("role", () => {
			it("TC-010: role を省略すると invalid になる", () => {
				const { role: _r, ...data } = VALID_DATA;
				const result = signUpSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("権限を選択してください");
			});

			it("TC-011: role に null を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, role: null });
				expect(result.success).toBe(false);
			});
		});
	});

	// -------------------------------------------------------------------------
	// 形式・制約チェック（100〜499）
	// -------------------------------------------------------------------------

	describe("形式・制約チェック（100〜499）", () => {
		describe("email", () => {
			it("TC-101: email にメール形式以外を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, email: "invalid" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("有効なメールアドレスを入力してください");
			});

			it("TC-102: email に 256 文字を指定すると invalid になる", () => {
				const longEmail = `${"a".repeat(244)}@example.com`; // 256 chars
				const result = signUpSchema.safeParse({ ...VALID_DATA, email: longEmail });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"メールアドレスは255文字以内で入力してください",
				);
			});
		});

		describe("password", () => {
			it("TC-110: password に 7 文字（Abcd123）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "Abcd123",
					confirmPassword: "Abcd123",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは8文字以上で入力してください");
			});

			it("TC-111: password に 256 文字を指定すると invalid になる", () => {
				const longPassword = `Aa1${"b".repeat(253)}`; // 256 chars
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: longPassword,
					confirmPassword: longPassword,
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは255文字以内で入力してください");
			});

			it("TC-112: password に小文字のみ（abcdefgh）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "abcdefgh",
					confirmPassword: "abcdefgh",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-113: password に大文字のみ（ABCDEFGH）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "ABCDEFGH",
					confirmPassword: "ABCDEFGH",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-114: password に数字のみ（12345678）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "12345678",
					confirmPassword: "12345678",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-115: password に大文字・小文字のみ（ABCDefgh）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "ABCDefgh",
					confirmPassword: "ABCDefgh",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-116: password に大文字・数字のみ（ABCD1234）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					password: "ABCD1234",
					confirmPassword: "ABCD1234",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-117: password に小文字・数字のみ（abcd1234）を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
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
			it("TC-120: confirmPassword が password と異なると invalid になる", () => {
				const result = signUpSchema.safeParse({
					...VALID_DATA,
					confirmPassword: "DifferentPass1",
				});
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードが一致しません");
			});
		});

		describe("role", () => {
			it("TC-130: role に ADMIN/MEMBER 以外の値を指定すると invalid になる", () => {
				const result = signUpSchema.safeParse({ ...VALID_DATA, role: "guest" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("権限の値が正しくありません");
			});
		});
	});

	// -------------------------------------------------------------------------
	// 正常系バリエーション（500〜599）
	// -------------------------------------------------------------------------

	describe("正常系バリエーション（500〜599）", () => {
		it("TC-501: 有効なデータを指定すると valid になる", () => {
			const result = signUpSchema.safeParse(VALID_DATA);
			expect(result.success).toBe(true);
		});

		it("TC-502: email に 255 文字以内の有効なメールアドレスを指定すると valid になる", () => {
			const result = signUpSchema.safeParse({ ...VALID_DATA, email: "test@example.com" });
			expect(result.success).toBe(true);
		});

		it("TC-503: password に 8 文字（Abcde12f）を指定すると valid になる", () => {
			const result = signUpSchema.safeParse({
				...VALID_DATA,
				password: "Abcde12f",
				confirmPassword: "Abcde12f",
			});
			expect(result.success).toBe(true);
		});

		it("TC-504: password に 255 文字の有効な文字列を指定すると valid になる", () => {
			const longPassword = `Aa1${"b".repeat(252)}`; // 255 chars
			const result = signUpSchema.safeParse({
				...VALID_DATA,
				password: longPassword,
				confirmPassword: longPassword,
			});
			expect(result.success).toBe(true);
		});

		it("TC-505: role に MEMBER を指定すると valid になる", () => {
			const result = signUpSchema.safeParse({ ...VALID_DATA, role: "MEMBER" });
			expect(result.success).toBe(true);
		});

		it("TC-506: role に ADMIN を指定すると valid になる", () => {
			const result = signUpSchema.safeParse({ ...VALID_DATA, role: "ADMIN" });
			expect(result.success).toBe(true);
		});
	});

	// -------------------------------------------------------------------------
	// API 変換（600〜699）
	// -------------------------------------------------------------------------

	describe("API 変換（600〜699）", () => {
		it("TC-601: 有効なデータで送信すると requestSignup が正しい引数で呼ばれる", async () => {
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authApi.requestSignup).toHaveBeenCalledWith(VALID_DATA.email);
		});

		it("TC-602: requestSignup 成功後に signup が正しい引数で呼ばれる", async () => {
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authApi.signup).toHaveBeenCalledWith(
				"test-token",
				VALID_DATA.email,
				VALID_DATA.password,
				VALID_DATA.role,
			);
		});

		it("TC-603: 送信成功後に navigate が /sign-in へ呼ばれる", async () => {
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(mockNavigate).toHaveBeenCalledWith("/sign-in");
		});

		it("TC-604: role:MEMBER で送信すると signup の第4引数が MEMBER になる", async () => {
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", "MEMBER");
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authApi.signup).toHaveBeenCalledWith(
				"test-token",
				VALID_DATA.email,
				VALID_DATA.password,
				"MEMBER",
			);
		});

		it("TC-605: role:ADMIN で送信すると signup の第4引数が ADMIN になる", async () => {
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", "ADMIN");
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authApi.signup).toHaveBeenCalledWith(
				"test-token",
				VALID_DATA.email,
				VALID_DATA.password,
				"ADMIN",
			);
		});
	});

	// -------------------------------------------------------------------------
	// API エラー処理（700〜799）
	// -------------------------------------------------------------------------

	describe("API エラー処理（700〜799）", () => {
		it("TC-701: requestSignup が Error をスローすると error にメッセージがセットされる", async () => {
			vi.mocked(authApi.requestSignup).mockRejectedValueOnce(new Error("エラーメッセージ"));
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("エラーメッセージ");
		});

		it("TC-702: signup が Error をスローすると error にメッセージがセットされる", async () => {
			vi.mocked(authApi.signup).mockRejectedValueOnce(new Error("エラーメッセージ"));
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("エラーメッセージ");
		});

		it("TC-703: requestSignup が Error インスタンス以外をスローすると error に「サインアップに失敗しました」がセットされる", async () => {
			vi.mocked(authApi.requestSignup).mockRejectedValueOnce("文字列エラー");
			const { result } = renderHook(() => useSignUp());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
				result.current.form.setValue("confirmPassword", VALID_DATA.confirmPassword);
				result.current.form.setValue("role", VALID_DATA.role);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("サインアップに失敗しました");
		});
	});
});
