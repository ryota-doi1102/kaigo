import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError, errorHandler } from "../../../middleware/error.js";
import { authRoute } from "../../../routes/auth.js";
import { authService } from "../../../services/authService/index.js";
import type { ErrorResponse } from "../../../types/api.js";

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({
		info: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
		debug: vi.fn(),
	}),
	initLogger: vi.fn(),
}));

vi.mock("../../../services/authService/index.js", () => ({
	authService: {
		requestSignup: vi.fn(),
		signup: vi.fn(),
		signin: vi.fn(),
		refresh: vi.fn(),
		signout: vi.fn(),
		requestPasswordReset: vi.fn(),
		resetPassword: vi.fn(),
	},
}));

const app = new OpenAPIHono();
app.route("/api/v1/auth", authRoute);
app.onError(errorHandler);

const VALID_TOKEN = "550e8400-e29b-41d4-a716-446655440000";
const MIN_BODY = {
	token: VALID_TOKEN,
	email: "test@example.com",
	password: "Password1",
	role: "MEMBER",
};

const post = (body: unknown, headers?: Record<string, string>) => {
	return app.request("/api/v1/auth/signup", {
		method: "POST",
		headers: { "Content-Type": "application/json", ...headers },
		body: JSON.stringify(body),
	});
};

describe("API-AUTH-02 POST /api/v1/auth/signup", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(authService.signup).mockResolvedValue({ accessToken: "mock-access-token" });
	});

	// -------------------------------------------------------------------------
	// TC-001〜099: 認証系
	// -------------------------------------------------------------------------
	describe("認証系", () => {
		it("TC-001: BearerトークンつきでもリクエストをPOSTできる（認証ヘッダーは無視される）", async () => {
			const res = await post(MIN_BODY, { Authorization: "Bearer fake_token" });
			expect(res.status).toBe(201);
		});
	});

	// -------------------------------------------------------------------------
	// TC-300〜399: リクエストチェック（ボディ）
	// -------------------------------------------------------------------------
	describe("リクエストチェック（ボディ）", () => {
		describe("token", () => {
			it("TC-301: tokenを省略する", async () => {
				const { token: _, ...body } = MIN_BODY;
				const res = await post(body);
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("トークンを入力してください");
			});

			it("TC-302: tokenにnullを指定する", async () => {
				const res = await post({ ...MIN_BODY, token: null });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
			});

			it("TC-303: tokenに空文字を指定する", async () => {
				const res = await post({ ...MIN_BODY, token: "" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("トークンを入力してください");
			});

			it("TC-304: tokenにUUID v4形式でない文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, token: "not-a-uuid" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("UUID v4形式で入力してください");
			});

			it("TC-305: tokenに256文字の文字列を指定する", async () => {
				// uuid()はmax(255)より先に検証されるため、メッセージはアサートしない
				const res = await post({ ...MIN_BODY, token: "a".repeat(256) });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
			});
		});

		describe("email", () => {
			it("TC-306: emailを省略する", async () => {
				const { email: _, ...body } = MIN_BODY;
				const res = await post(body);
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("メールアドレスを入力してください");
			});

			it("TC-307: emailにメールアドレス形式でない文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, email: "not-an-email" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("有効なメールアドレスを入力してください");
			});

			it("TC-308: emailに256文字の文字列を指定する", async () => {
				const email = `${"a".repeat(244)}@example.com`; // 256文字
				const res = await post({ ...MIN_BODY, email });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("メールアドレスは255文字以内で入力してください");
			});
		});

		describe("password", () => {
			it("TC-309: passwordを省略する", async () => {
				const { password: _, ...body } = MIN_BODY;
				const res = await post(body);
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("パスワードを入力してください");
			});

			it("TC-310: passwordに7文字の文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, password: "Pass123" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("パスワードは8文字以上で入力してください");
			});

			it("TC-311: passwordに256文字の文字列を指定する", async () => {
				const password = `Aa1${"a".repeat(253)}`; // 256文字・regex通過
				const res = await post({ ...MIN_BODY, password });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("パスワードは255文字以内で入力してください");
			});

			it("TC-312: passwordに大文字を含まない文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, password: "password1" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-313: passwordに小文字を含まない文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, password: "PASSWORD1" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});

			it("TC-314: passwordに数字を含まない文字列を指定する", async () => {
				const res = await post({ ...MIN_BODY, password: "Password" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe(
					"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
				);
			});
		});

		describe("role", () => {
			it("TC-315: roleを省略する", async () => {
				const { role: _, ...body } = MIN_BODY;
				const res = await post(body);
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("権限を選択してください");
			});

			it("TC-316: roleにADMIN/MEMBER以外を指定する", async () => {
				const res = await post({ ...MIN_BODY, role: "user" });
				expect(res.status).toBe(422);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("VALIDATION_ERROR");
				expect(json.error.messages[0]).toBe("権限の値が正しくありません");
			});
		});

		describe("リクエストボディ全体", () => {
			it("TC-374: リクエストボディを送信しない（空リクエスト）", async () => {
				const res = await app.request("/api/v1/auth/signup", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
				});
				expect(res.status).toBe(400);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("BAD_REQUEST");
				expect(json.error.messages[0]).toBe("リクエストの形式が正しくありません");
			});

			it("TC-375: Content-Typeがapplication/jsonでないリクエストを送信する", async () => {
				const res = await app.request("/api/v1/auth/signup", {
					method: "POST",
					headers: { "Content-Type": "text/plain" },
					body: "invalid json content",
				});
				expect(res.status).toBe(400);
				const json = (await res.json()) as ErrorResponse;
				expect(json.error.code).toBe("BAD_REQUEST");
				expect(json.error.messages[0]).toBe("リクエストの形式が正しくありません");
			});
		});
	});

	// -------------------------------------------------------------------------
	// TC-400〜499: 分岐処理
	// -------------------------------------------------------------------------
	describe("分岐処理", () => {
		it("TC-401: 有効なトークン・メールアドレス・パスワード・role:MEMBER を指定してリクエストを送信する", async () => {
			const res = await post(MIN_BODY);
			expect(res.status).toBe(201);
			const json = (await res.json()) as { data: { accessToken: string } };
			expect(json.data.accessToken).toBe("mock-access-token");
		});

		it("TC-402: role:ADMIN を指定して完全なリクエストを送信する", async () => {
			const res = await post({ ...MIN_BODY, role: "ADMIN" });
			expect(res.status).toBe(201);
			const json = (await res.json()) as { data: { accessToken: string } };
			expect(json.data.accessToken).toBe("mock-access-token");
		});

		it("TC-403: 存在しないトークンを指定する", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです"),
			);
			const res = await post(MIN_BODY);
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("トークンが無効または期限切れです");
		});

		it("TC-404: 有効期限切れのトークンを指定する", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです"),
			);
			const res = await post(MIN_BODY);
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("トークンが無効または期限切れです");
		});

		it("TC-405: 使用済みのトークンを指定する", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです"),
			);
			const res = await post(MIN_BODY);
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("トークンが無効または期限切れです");
		});

		it("TC-406: トークン発行時のメールアドレスと異なるメールアドレスを指定する", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです"),
			);
			const res = await post({ ...MIN_BODY, email: "other@example.com" });
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("トークンが無効または期限切れです");
		});

		it("TC-407: 既に登録済みのメールアドレスを指定する", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(409, "CONFLICT", "このメールアドレスは既に登録済みです"),
			);
			const res = await post(MIN_BODY);
			expect(res.status).toBe(409);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("CONFLICT");
			expect(json.error.messages[0]).toBe("このメールアドレスは既に登録済みです");
		});
	});

	// -------------------------------------------------------------------------
	// TC-500〜599: エラー（500系）
	// -------------------------------------------------------------------------
	describe("エラー（500系）", () => {
		it("TC-501: DB接続失敗時に500を返す", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(new Error("DB connection failed"));
			const res = await post(MIN_BODY);
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
			expect(json.is_success).toBe(false);
		});

		it("TC-502: トランザクション内でDBエラーが発生した場合500を返す", async () => {
			vi.mocked(authService.signup).mockRejectedValueOnce(
				new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました"),
			);
			const res = await post(MIN_BODY);
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
			expect(json.error.messages[0]).toBe("予期せぬエラーが発生しました");
		});

		it("TC-503: NODE_ENV=production時にスタックトレースがレスポンスに含まれない", async () => {
			vi.stubEnv("NODE_ENV", "production");
			vi.mocked(authService.signup).mockRejectedValueOnce(new Error("DB error"));
			const res = await post(MIN_BODY);
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json).not.toHaveProperty("stack");
			expect(json.error).not.toHaveProperty("stack");
			vi.unstubAllEnvs();
		});
	});
});
