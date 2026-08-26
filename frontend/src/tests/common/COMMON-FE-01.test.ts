import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "@/lib/api/client";
import * as authLib from "@/lib/auth";

// 対象モジュール: apiFetch / ApiError（frontend/src/lib/api/client.ts）
// 仕様書: docs/tests/common/frontend/COMMON-FE-01.md
//
// 画面テストは `@/lib/api/auth` をモックするため apiFetch は常にバイパスされる。
// 全 API 呼び出しの土台であり、実挙動を担保するのはこのファイルだけ。

vi.mock("@/lib/auth");

/** 成功レスポンス */
const ok = (data: unknown, status = 200) =>
	new Response(JSON.stringify({ status_code: status, is_success: true, data }), {
		status,
		headers: { "content-type": "application/json" },
	});

/** エラーレスポンス */
const ng = (status: number, code: string, messages: string[]) =>
	new Response(
		JSON.stringify({ status_code: status, is_success: false, error: { code, messages } }),
		{
			status,
			headers: { "content-type": "application/json" },
		},
	);

beforeEach(() => {
	vi.clearAllMocks();
	vi.stubGlobal("fetch", vi.fn());
	vi.mocked(authLib.getAccessToken).mockReturnValue(null);
	vi.mocked(authLib.clearTokens).mockReturnValue(undefined);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("COMMON-FE-01 apiFetch / ApiError", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 指定したパスとオプションで fetch を呼ぶ", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ok({ id: "1" }));

			await apiFetch("/api/v1/example", { method: "POST", body: JSON.stringify({ a: 1 }) });

			expect(fetch).toHaveBeenCalledWith(
				"/api/v1/example",
				expect.objectContaining({ method: "POST", body: JSON.stringify({ a: 1 }) }),
			);
		});

		it("TC-002: Content-Type に application/json を設定する", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ok(null));

			await apiFetch("/api/v1/example");

			const [, options] = vi.mocked(fetch).mock.calls[0] ?? [];
			expect((options?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
		});

		it("TC-003: 成功レスポンスの JSON をそのまま返す", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ok({ token: "abc" }));

			const result = await apiFetch<{ data: { token: string } }>("/api/v1/example");

			expect(result.data).toEqual({ token: "abc" });
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: トークンがあるとき Authorization ヘッダーを付与する", async () => {
			vi.mocked(authLib.getAccessToken).mockReturnValue("test-token");
			vi.mocked(fetch).mockResolvedValueOnce(ok(null));

			await apiFetch("/api/v1/example");

			const [, options] = vi.mocked(fetch).mock.calls[0] ?? [];
			expect((options?.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
		});

		it("TC-102: トークンがないとき Authorization ヘッダーを付与しない", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ok(null));

			await apiFetch("/api/v1/example");

			const [, options] = vi.mocked(fetch).mock.calls[0] ?? [];
			expect(options?.headers as Record<string, string>).not.toHaveProperty("Authorization");
		});

		it("TC-103: 呼び出し側の headers を上書きとして反映する", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ok(null));

			await apiFetch("/api/v1/example", { headers: { "X-Custom": "value" } });

			const [, options] = vi.mocked(fetch).mock.calls[0] ?? [];
			expect((options?.headers as Record<string, string>)["X-Custom"]).toBe("value");
		});

		it("TC-104: 204 No Content のときは undefined を返す", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));

			const result = await apiFetch("/api/v1/example");

			expect(result).toBeUndefined();
		});

		it("TC-201: 4xx を ApiError に変換して投げる", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				ng(409, "CONFLICT", ["このメールアドレスは既に登録済みです"]),
			);

			await expect(apiFetch("/api/v1/example")).rejects.toBeInstanceOf(ApiError);
		});

		it("TC-202: ApiError にステータスとメッセージを保持する", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				ng(422, "VALIDATION_ERROR", ["A が不正です", "B が不正です"]),
			);

			await expect(apiFetch("/api/v1/example")).rejects.toMatchObject({
				status: 422,
				messages: ["A が不正です", "B が不正です"],
				message: "A が不正です",
			});
		});

		it("TC-203: 5xx も ApiError に変換して投げる", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				ng(500, "INTERNAL_SERVER_ERROR", ["予期せぬエラーが発生しました"]),
			);

			await expect(apiFetch("/api/v1/example")).rejects.toMatchObject({ status: 500 });
		});

		it("TC-204: エラーボディに messages が無い場合は既定メッセージを使う", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(
				new Response(JSON.stringify({ status_code: 400, is_success: false }), {
					status: 400,
					headers: { "content-type": "application/json" },
				}),
			);

			await expect(apiFetch("/api/v1/example")).rejects.toMatchObject({
				messages: ["エラーが発生しました"],
			});
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: 401 かつトークンありのときトークンを破棄する", async () => {
			vi.mocked(authLib.getAccessToken).mockReturnValue("expired-token");
			vi.mocked(fetch).mockResolvedValueOnce(ng(401, "UNAUTHORIZED", ["トークンが無効です"]));

			await apiFetch("/api/v1/example");

			expect(authLib.clearTokens).toHaveBeenCalledOnce();
		});

		it("TC-302: 401 かつトークンなしのときは ApiError を投げる", async () => {
			vi.mocked(fetch).mockResolvedValueOnce(ng(401, "UNAUTHORIZED", ["認証が必要です"]));

			await expect(apiFetch("/api/v1/example")).rejects.toBeInstanceOf(ApiError);
			expect(authLib.clearTokens).not.toHaveBeenCalled();
		});

		it("TC-303: 通信失敗（fetch の reject）はそのまま伝播する", async () => {
			vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Failed to fetch"));

			await expect(apiFetch("/api/v1/example")).rejects.toThrow("Failed to fetch");
		});

		it("TC-304: ApiError は messages に文字列を渡しても配列として保持する", () => {
			const err = new ApiError(400, "単一メッセージ");

			expect(err.messages).toEqual(["単一メッセージ"]);
			expect(err.message).toBe("単一メッセージ");
			expect(err).toBeInstanceOf(Error);
		});
	});
});
