import { signinFormSchema } from "@shared/schemas/auth";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "@/lib/api/auth";
import * as authLib from "@/lib/auth";
import { useSignIn } from "@/pages/auth/SignIn/useSignIn";

const mockNavigate = vi.fn();

vi.mock("@/lib/api/auth");
vi.mock("@/lib/auth");
vi.mock("react-router-dom", () => ({
	useNavigate: () => mockNavigate,
}));

const VALID_DATA = {
	email: "test@example.com",
	password: "Password123",
};

describe("SCR-AUTH-01 useSignIn", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(authApi.signin).mockResolvedValue({
			accessToken: "access-token",
			refreshToken: "refresh-token",
		});
	});

	describe("必須チェック（001〜099）", () => {
		describe("email", () => {
			it("TC-001: email を省略すると invalid になる", () => {
				const { email: _e, ...data } = VALID_DATA;
				const result = signinFormSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスは必須項目です");
			});

			it("TC-002: email に空文字を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, email: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("メールアドレスは必須項目です");
			});

			it("TC-003: email に null を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, email: null });
				expect(result.success).toBe(false);
			});
		});

		describe("password", () => {
			it("TC-004: password を省略すると invalid になる", () => {
				const { password: _p, ...data } = VALID_DATA;
				const result = signinFormSchema.safeParse(data);
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは必須項目です");
			});

			it("TC-005: password に空文字を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, password: "" });
				expect(result.success).toBe(false);
				expect(result.error?.issues[0].message).toBe("パスワードは必須項目です");
			});

			it("TC-006: password に null を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, password: null });
				expect(result.success).toBe(false);
			});
		});
	});

	describe("形式・制約チェック（100〜499）", () => {
		describe("email", () => {
			it("TC-101: email に string 以外の型（number）を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, email: 123 });
				expect(result.success).toBe(false);
			});
		});

		describe("password", () => {
			it("TC-102: password に string 以外の型（number）を指定すると invalid になる", () => {
				const result = signinFormSchema.safeParse({ ...VALID_DATA, password: 123 });
				expect(result.success).toBe(false);
			});
		});
	});

	describe("正常系バリエーション（500〜599）", () => {
		it("TC-501: 必須項目のみで valid になる", () => {
			const result = signinFormSchema.safeParse(VALID_DATA);
			expect(result.success).toBe(true);
		});
	});

	describe("API 変換（600〜699）", () => {
		it("TC-601: メールアドレスとパスワードを入力して送信すると signin が正しい引数で呼ばれる", async () => {
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authApi.signin).toHaveBeenCalledWith(VALID_DATA.email, VALID_DATA.password);
		});

		it("TC-602: 送信成功後に setTokens が呼ばれる", async () => {
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(authLib.setTokens).toHaveBeenCalledWith("access-token", "refresh-token");
		});

		it("TC-603: 送信成功後に navigate が / へ呼ばれる", async () => {
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(mockNavigate).toHaveBeenCalledWith("/");
		});
	});

	describe("API エラー処理（700〜799）", () => {
		it("TC-701: signin が Error をスローすると error にメッセージがセットされる", async () => {
			vi.mocked(authApi.signin).mockRejectedValueOnce(new Error("エラーメッセージ"));
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("エラーメッセージ");
		});

		it("TC-702: signin が Error インスタンス以外をスローすると error に「サインインに失敗しました」がセットされる", async () => {
			vi.mocked(authApi.signin).mockRejectedValueOnce("文字列エラー");
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("サインインに失敗しました");
		});

		it("TC-703: レスポンスの accessToken が空文字の場合、error に「サーバーエラーが発生しました」がセットされる", async () => {
			vi.mocked(authApi.signin).mockResolvedValueOnce({
				accessToken: "",
				refreshToken: "refresh-token",
			});
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("サーバーエラーが発生しました");
		});

		it("TC-704: レスポンスの refreshToken が空文字の場合、error に「サーバーエラーが発生しました」がセットされる", async () => {
			vi.mocked(authApi.signin).mockResolvedValueOnce({
				accessToken: "access-token",
				refreshToken: "",
			});
			const { result } = renderHook(() => useSignIn());

			await act(async () => {
				result.current.form.setValue("email", VALID_DATA.email);
				result.current.form.setValue("password", VALID_DATA.password);
			});

			await act(async () => {
				await result.current.handleSubmit();
			});

			expect(result.current.error).toBe("サーバーエラーが発生しました");
		});
	});
});
