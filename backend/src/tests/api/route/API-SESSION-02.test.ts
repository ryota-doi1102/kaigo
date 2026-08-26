import { OpenAPIHono } from "@hono/zod-openapi";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../../middleware/error.js";
import { sessionRoute } from "../../../routes/session.js";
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

const app = new OpenAPIHono();
app.route("/api/v1/session", sessionRoute);
app.onError(errorHandler);

const GATEKEEPER_BASE_URL = "https://gatekeeper.example.com";
const SIGNIN_URL = `${GATEKEEPER_BASE_URL}/auth/sign-in`;

const get = (headers?: Record<string, string>) =>
	app.request("/api/v1/session/redirect", { headers });

describe("API-SESSION-02 GET /api/v1/session/redirect", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// 本APIは production のみ有効
		vi.stubEnv("NODE_ENV", "production");
		vi.stubEnv("GATEKEEPER_BASE_URL", GATEKEEPER_BASE_URL);
	});

	afterAll(() => {
		vi.unstubAllEnvs();
	});

	// -------------------------------------------------------------------------
	// TC-001〜099: 認証系
	// -------------------------------------------------------------------------
	describe("認証系", () => {
		it("TC-001: access_token Cookie なしでリクエストを送信する", async () => {
			// 未認証時に遷移させるエンドポイントのため requireAuth() を適用しない
			const res = await get();
			expect(res.status).toBe(302);
		});

		it("TC-002: 無効な access_token Cookie を付与する（無視される）", async () => {
			const res = await get({ Cookie: "access_token=invalid_token" });
			expect(res.status).toBe(302);
			expect(res.headers.get("location")).toBe(SIGNIN_URL);
		});

		it("TC-003: Authorization ヘッダーを付与する（無視される）", async () => {
			const res = await get({ Authorization: "Bearer invalid_token" });
			expect(res.status).toBe(302);
			expect(res.headers.get("location")).toBe(SIGNIN_URL);
		});
	});

	// -------------------------------------------------------------------------
	// TC-400〜499: 分岐処理
	// -------------------------------------------------------------------------
	describe("分岐処理", () => {
		it("TC-401: GATEKEEPER_BASE_URL を設定した状態でリクエストを送信する", async () => {
			const res = await get();
			expect(res.status).toBe(302);
			expect(res.headers.get("location")).toBe(SIGNIN_URL);
		});

		it("TC-402: レスポンスボディが空である", async () => {
			const res = await get();
			// Gatekeeper の URL は Location ヘッダーにのみ現れ、ボディには含めない
			expect(await res.text()).toBe("");
		});

		it("TC-403: GATEKEEPER_BASE_URL に末尾スラッシュを含む値を設定する", async () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", `${GATEKEEPER_BASE_URL}/`);

			const res = await get();
			expect(res.status).toBe(302);
			expect(res.headers.get("location")).toBe(SIGNIN_URL);
		});
	});

	// -------------------------------------------------------------------------
	// TC-500〜599: エラー
	// -------------------------------------------------------------------------
	describe("エラー", () => {
		it("TC-501: GATEKEEPER_BASE_URL が未設定", async () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", undefined);

			const res = await get();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
			expect(json.error.messages[0]).toBe("サーバーエラーが発生しました");
		});

		it("TC-502: GATEKEEPER_BASE_URL に空文字を設定する", async () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", "");

			const res = await get();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages[0]).toBe("サーバーエラーが発生しました");
		});

		it("TC-503: NODE_ENV=production 時の 500 にスタックトレースが含まれない", async () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", "");

			const res = await get();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json).not.toHaveProperty("stack");
			expect(json.error).not.toHaveProperty("stack");
		});
	});
});
