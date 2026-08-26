import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSigninRedirectUrl } from "../../../services/sessionService/API-SESSION-02.js";

// 対象サービス: buildSigninRedirectUrl（backend/src/services/sessionService/API-SESSION-02.ts）
// 仕様書: docs/tests/api/service/SESSION/API-SESSION-02.md
// リポジトリを使わないため、モックはロガーのみ

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

const BASE_URL = "https://gatekeeper.example.com";
const EXPECTED = `${BASE_URL}/auth/sign-in`;

beforeEach(() => {
	vi.clearAllMocks();
	vi.unstubAllEnvs();
});

afterAll(() => {
	vi.unstubAllEnvs();
});

describe("API-SESSION-02 buildSigninRedirectUrl", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 末尾スラッシュなしのベース URL からリダイレクト先を組み立てる", () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", BASE_URL);

			expect(buildSigninRedirectUrl()).toBe(EXPECTED);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: 末尾スラッシュが1つあっても同じ URL を返す", () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", `${BASE_URL}/`);

			expect(buildSigninRedirectUrl()).toBe(EXPECTED);
		});

		it("TC-102: 末尾スラッシュが複数あっても同じ URL を返す", () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", `${BASE_URL}///`);

			expect(buildSigninRedirectUrl()).toBe(EXPECTED);
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: GATEKEEPER_BASE_URL が未設定の場合のエラー内容", () => {
			vi.stubEnv("GATEKEEPER_BASE_URL", "");

			expect(() => buildSigninRedirectUrl()).toThrowError(
				expect.objectContaining({
					statusCode: 500,
					code: "INTERNAL_SERVER_ERROR",
					message: "サーバーエラーが発生しました",
				}),
			);
		});
	});
});
