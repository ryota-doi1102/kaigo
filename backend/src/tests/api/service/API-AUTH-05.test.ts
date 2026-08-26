import { beforeEach, describe, expect, it, vi } from "vitest";
import { refreshTokenRepository } from "../../../repositories/index.js";
import { signout } from "../../../services/authService/API-AUTH-05.js";

// 対象サービス: signout（backend/src/services/authService/API-AUTH-05.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-05.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	refreshTokenRepository: { findByToken: vi.fn(), revokeById: vi.fn() },
}));

const TOKEN = "550e8400-e29b-41d4-a716-446655440000";
const TOKEN_ID = "token-id";

/** 有効なリフレッシュトークンのレコード */
const validTokenRecord = (overrides: Record<string, unknown> = {}) =>
	({
		id: TOKEN_ID,
		userId: "11111111-1111-1111-1111-111111111111",
		token: TOKEN,
		expiresAt: new Date(Date.now() + 60_000),
		revokedAt: null,
		...overrides,
	}) as never;

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(validTokenRecord());
	vi.mocked(refreshTokenRepository.revokeById).mockResolvedValue(undefined as never);
});

describe("API-AUTH-05 signout", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 有効なトークンで例外を投げずに完了する", async () => {
			await expect(signout(TOKEN)).resolves.toBeUndefined();
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: トークンが存在しない場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signout(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-102: トークンが失効済みの場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ revokedAt: new Date() }),
			);

			await expect(signout(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-103: トークンが期限切れの場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
			);

			await expect(signout(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: トークンが無効な場合のエラー内容", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signout(TOKEN)).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "トークンが無効です",
			});
		});

		it("TC-302: トークンの失効に失敗した場合のエラー内容", async () => {
			vi.mocked(refreshTokenRepository.revokeById).mockRejectedValueOnce(new Error("DB error"));

			await expect(signout(TOKEN)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: revokeById が対象トークンの ID で1回呼ばれる", async () => {
			await signout(TOKEN);

			expect(refreshTokenRepository.revokeById).toHaveBeenCalledTimes(1);
			expect(refreshTokenRepository.revokeById).toHaveBeenCalledWith(TOKEN_ID);
		});

		it("TC-402: トークンが無効な場合は失効を行わない", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signout(TOKEN)).rejects.toThrow();
			expect(refreshTokenRepository.revokeById).not.toHaveBeenCalled();
		});
	});
});
