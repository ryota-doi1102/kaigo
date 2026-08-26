import { OpenAPIHono } from "@hono/zod-openapi";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../../middleware/error.js";
import { sessionRoute } from "../../../routes/session.js";
import type { ErrorResponse, SuccessResponse } from "../../../types/api.js";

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
const CLIENT_APP_ID = "11111111-1111-1111-1111-111111111111";
const OTHER_APP_ID = "22222222-2222-2222-2222-222222222222";
const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const USER_EMAIL = "user@example.com";

type SessionData = { id: string; email: string; role: string };

/** Introspection API の 200 レスポンス */
const introspection = (roles: unknown[]) =>
	new Response(JSON.stringify({ data: { userId: USER_ID, email: USER_EMAIL, roles } }), {
		status: 200,
		headers: { "content-type": "application/json" },
	});

/** Introspection が返す自アプリのロール */
const appRole = (roleType: string) => ({
	appId: CLIENT_APP_ID,
	roleId: "33333333-3333-3333-3333-333333333333",
	roleType,
});

const get = (headers?: Record<string, string>) => app.request("/api/v1/session", { headers });

/** 有効な access_token Cookie 付きのリクエスト */
const getWithCookie = () => get({ Cookie: "access_token=valid_token" });

describe("API-SESSION-01 GET /api/v1/session", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// 本APIは production のみ有効なため、本番と同じ検証経路（Gatekeeper Introspection）で確認する
		vi.stubEnv("NODE_ENV", "production");
		vi.stubEnv("GATEKEEPER_BASE_URL", GATEKEEPER_BASE_URL);
		vi.stubEnv("GATEKEEPER_CLIENT_APP_ID", CLIENT_APP_ID);
		vi.stubGlobal("fetch", vi.fn());
	});

	afterAll(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	// -------------------------------------------------------------------------
	// TC-001〜099: 認証系
	// -------------------------------------------------------------------------
	describe("認証系", () => {
		it("TC-001: access_token Cookie なしでリクエストを送信する", async () => {
			const res = await get();
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("認証が必要です");
			// Cookie が無い時点で Gatekeeper へは問い合わせない
			expect(fetch).not.toHaveBeenCalled();
		});

		it("TC-002: Introspection が 401 を返す（無効・期限切れトークン）", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 401 }));

			const res = await getWithCookie();
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("UNAUTHORIZED");
			expect(json.error.messages[0]).toBe("トークンが無効です");
		});

		it("TC-003: access_token Cookie なしで Authorization ヘッダーのみを付与する", async () => {
			const res = await get({ Authorization: "Bearer valid_token" });
			expect(res.status).toBe(401);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages[0]).toBe("認証が必要です");
		});

		it("TC-004: roles に自アプリのロールが含まれない", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				introspection([{ appId: OTHER_APP_ID, roleId: "r1", roleType: "ADMIN" }]),
			);

			const res = await getWithCookie();
			expect(res.status).toBe(403);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("FORBIDDEN");
			expect(json.error.messages[0]).toBe("この操作を行う権限がありません");
		});
	});

	// -------------------------------------------------------------------------
	// TC-400〜499: 分岐処理
	// -------------------------------------------------------------------------
	describe("分岐処理", () => {
		it("TC-401: 自アプリのロールが MEMBER 1件のみ", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(introspection([appRole("MEMBER")]));

			const res = await getWithCookie();
			expect(res.status).toBe(200);
			const json = (await res.json()) as SuccessResponse<SessionData>;
			expect(json.data.role).toBe("MEMBER");
		});

		it("TC-402: 自アプリのロールに ADMIN と MEMBER の両方を持つ", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(introspection([appRole("MEMBER"), appRole("ADMIN")]));

			const res = await getWithCookie();
			expect(res.status).toBe(200);
			const json = (await res.json()) as SuccessResponse<SessionData>;
			// 複数のロールを持つ場合は ADMIN を優先する
			expect(json.data.role).toBe("ADMIN");
		});

		it("TC-403: 自アプリのロールに加えて他アプリのロールを持つ", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				introspection([
					appRole("MEMBER"),
					{ appId: OTHER_APP_ID, roleId: "r9", roleType: "ADMIN" },
				]),
			);

			const res = await getWithCookie();
			expect(res.status).toBe(200);
			const json = (await res.json()) as SuccessResponse<SessionData>;
			// 他アプリの ADMIN は判定に影響しない
			expect(json.data.role).toBe("MEMBER");
		});

		it("TC-404: 正常なリクエストのレスポンス形式", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(introspection([appRole("ADMIN")]));

			const res = await getWithCookie();
			expect(res.status).toBe(200);
			const json = (await res.json()) as SuccessResponse<SessionData>;
			expect(json.status_code).toBe(200);
			expect(json.is_success).toBe(true);
			expect(Object.keys(json.data).sort()).toEqual(["email", "id", "role"]);
		});

		it("TC-405: data.id・data.email が Introspection のレスポンスと一致する", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(introspection([appRole("MEMBER")]));

			const res = await getWithCookie();
			const json = (await res.json()) as SuccessResponse<SessionData>;
			expect(json.data.id).toBe(USER_ID);
			expect(json.data.email).toBe(USER_EMAIL);
		});

		it("TC-406: users テーブルにレコードが存在しなくても 200 を返す", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(introspection([appRole("MEMBER")]));

			// 自DBを一切参照しない実装のため、DB へ接続せずに 200 が返る
			const res = await getWithCookie();
			expect(res.status).toBe(200);
			const json = (await res.json()) as SuccessResponse<SessionData>;
			expect(json.data.id).toBe(USER_ID);
		});
	});

	// -------------------------------------------------------------------------
	// TC-500〜599: エラー
	// -------------------------------------------------------------------------
	describe("エラー", () => {
		it("TC-501: Introspection API の呼び出しが通信エラーで失敗する", async () => {
			vi.mocked(fetch).mockRejectedValueOnce(new TypeError("fetch failed"));

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
			expect(json.error.messages[0]).toBe("予期せぬエラーが発生しました");
		});

		it("TC-502: Introspection が 401 以外の非200（503）を返す", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 503 }));

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages[0]).toBe("予期せぬエラーが発生しました");
		});

		it("TC-503: Introspection のレスポンスに roleType が含まれない", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				introspection([{ appId: CLIENT_APP_ID, roleId: "r1" }]),
			);

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages[0]).toBe("予期せぬエラーが発生しました");
		});

		it("TC-504: GATEKEEPER_BASE_URL が未設定", async () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", "");

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
			expect(json.error.messages[0]).toBe("Gatekeeper connection is not configured");
		});

		it("TC-505: GATEKEEPER_CLIENT_APP_ID が未設定", async () => {
			vi.stubEnv("GATEKEEPER_CLIENT_APP_ID", "");

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages[0]).toBe("Gatekeeper connection is not configured");
		});

		it("TC-506: NODE_ENV=production 時の 500 にスタックトレースが含まれない", async () => {
			vi.mocked(fetch).mockRejectedValueOnce(new TypeError("fetch failed"));

			const res = await getWithCookie();
			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json).not.toHaveProperty("stack");
			expect(json.error).not.toHaveProperty("stack");
		});
	});
});
