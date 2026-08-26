import { OpenAPIHono } from "@hono/zod-openapi";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError, errorHandler, notFoundHandler } from "../../middleware/error.js";
import type { ErrorResponse } from "../../types/api.js";

// 対象モジュール: AppError / errorHandler / notFoundHandler（backend/src/middleware/error.ts）
// 仕様書: docs/tests/common/backend/COMMON-BE-03.md
//
// ルート層テスト 9 本が errorHandler を実物で組み込んでいるが、
// 変換ロジック自体（SyntaxError・本番でのメッセージ隠蔽等）を直接検証するのはこのファイル。
// 規約どおりロガーはモックしない。

/** 指定のエラーを throw するテスト用アプリを組み立てる */
const appThrowing = (err: unknown) => {
	const app = new OpenAPIHono();
	app.get("/boom", () => {
		throw err;
	});
	app.onError(errorHandler);
	app.notFound(notFoundHandler);
	return app;
};

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("COMMON-BE-03 errorHandler / notFoundHandler", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: AppError のステータス・コード・メッセージをレスポンスに変換する", async () => {
			const app = appThrowing(new AppError(404, "NOT_FOUND", "ユーザーが見つかりません"));

			const res = await app.request("/boom");

			expect(res.status).toBe(404);
			const json = (await res.json()) as ErrorResponse;
			expect(json).toEqual({
				status_code: 404,
				is_success: false,
				error: { code: "NOT_FOUND", messages: ["ユーザーが見つかりません"] },
			});
		});

		it("TC-002: AppError は statusCode / code / message を保持する", () => {
			const err = new AppError(409, "CONFLICT", "重複しています");

			expect(err.statusCode).toBe(409);
			expect(err.code).toBe("CONFLICT");
			expect(err.message).toBe("重複しています");
			expect(err.name).toBe("AppError");
			expect(err).toBeInstanceOf(Error);
		});

		it("TC-003: notFoundHandler は 404 と NOT_FOUND を返す", async () => {
			const app = appThrowing(new Error("使わない"));

			const res = await app.request("/存在しないパス");

			expect(res.status).toBe(404);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("NOT_FOUND");
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: SyntaxError は 400 BAD_REQUEST に変換する", async () => {
			const app = appThrowing(new SyntaxError("Unexpected token"));

			const res = await app.request("/boom");

			expect(res.status).toBe(400);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("BAD_REQUEST");
			expect(json.error.messages).toEqual(["リクエストの形式が正しくありません"]);
		});

		it("TC-102: AppError 以外の Error は 500 INTERNAL_SERVER_ERROR に変換する", async () => {
			const app = appThrowing(new Error("DB connection failed"));

			const res = await app.request("/boom");

			expect(res.status).toBe(500);
			const json = (await res.json()) as ErrorResponse;
			expect(json.error.code).toBe("INTERNAL_SERVER_ERROR");
		});

		it("TC-103: 非 Error の値も 500 に変換する", async () => {
			// Hono は非 Error の throw を onError に渡さず再 throw するため、
			// この防御的分岐はハンドラーを直接呼んで検証する
			const captured: { body?: ErrorResponse; status?: number } = {};
			const fakeContext = {
				json: (body: ErrorResponse, status: number) => {
					captured.body = body;
					captured.status = status;
					return new Response(null);
				},
			};

			await errorHandler("文字列エラー", fakeContext as never);

			expect(captured.status).toBe(500);
			expect(captured.body?.error.code).toBe("INTERNAL_SERVER_ERROR");
		});

		it("TC-104: 非本番では予期しないエラーのメッセージをそのまま返す", async () => {
			vi.stubEnv("NODE_ENV", "development");
			const app = appThrowing(new Error("内部の詳細メッセージ"));

			const res = await app.request("/boom");

			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages).toEqual(["内部の詳細メッセージ"]);
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: 本番では予期しないエラーの詳細を隠蔽する", async () => {
			vi.stubEnv("NODE_ENV", "production");
			const app = appThrowing(new Error("内部の詳細メッセージ"));

			const res = await app.request("/boom");

			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages).toEqual(["Internal server error"]);
			expect(JSON.stringify(json)).not.toContain("内部の詳細メッセージ");
		});

		it("TC-302: 本番でもレスポンスに stack キーを含めない", async () => {
			vi.stubEnv("NODE_ENV", "production");
			const app = appThrowing(new Error("boom"));

			const res = await app.request("/boom");

			const json = (await res.json()) as ErrorResponse;
			expect(json).not.toHaveProperty("stack");
			expect(json.error).not.toHaveProperty("stack");
		});

		it("TC-303: 本番でも AppError のメッセージは隠蔽しない（利用者向けの文言のため）", async () => {
			vi.stubEnv("NODE_ENV", "production");
			const app = appThrowing(new AppError(401, "UNAUTHORIZED", "認証が必要です"));

			const res = await app.request("/boom");

			const json = (await res.json()) as ErrorResponse;
			expect(json.error.messages).toEqual(["認証が必要です"]);
		});
	});
});
