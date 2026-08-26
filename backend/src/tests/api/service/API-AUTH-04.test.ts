import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshTokenRepository, userRepository } from "../../../repositories/index.js";
import { refresh } from "../../../services/authService/API-AUTH-04.js";

// 対象サービス: refresh（backend/src/services/authService/API-AUTH-04.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-04.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	refreshTokenRepository: { findByToken: vi.fn(), revokeById: vi.fn(), create: vi.fn() },
	userRepository: { findById: vi.fn() },
}));

const TOKEN = "550e8400-e29b-41d4-a716-446655440000";
const TOKEN_ID = "token-id";
const USER_ID = "11111111-1111-1111-1111-111111111111";

/** 有効なリフレッシュトークンのレコード */
const validTokenRecord = (overrides: Record<string, unknown> = {}) =>
	({
		id: TOKEN_ID,
		userId: USER_ID,
		token: TOKEN,
		expiresAt: new Date(Date.now() + 60_000),
		revokedAt: null,
		...overrides,
	}) as never;

beforeEach(() => {
	vi.clearAllMocks();
	vi.stubEnv("JWT_SECRET", "test-secret");
	vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(validTokenRecord());
	vi.mocked(refreshTokenRepository.revokeById).mockResolvedValue(undefined as never);
	vi.mocked(refreshTokenRepository.create).mockResolvedValue(undefined as never);
	vi.mocked(userRepository.findById).mockResolvedValue({
		id: USER_ID,
		email: "test@example.com",
		role: "MEMBER",
	} as never);
});

afterAll(() => {
	vi.unstubAllEnvs();
});

describe("API-AUTH-04 refresh", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 有効なリフレッシュトークンでトークンの組が返る", async () => {
			const result = await refresh(TOKEN);

			expect(result).toHaveProperty("accessToken");
			expect(result).toHaveProperty("refreshToken");
		});

		it("TC-002: 返るリフレッシュトークンが入力と異なる（ローテーション）", async () => {
			const result = await refresh(TOKEN);

			expect(result.refreshToken).not.toBe(TOKEN);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: トークンが存在しない場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(refresh(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-102: トークンが失効済みの場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ revokedAt: new Date() }),
			);

			await expect(refresh(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-103: トークンが期限切れの場合は 401 を投げる", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
			);

			await expect(refresh(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-104: トークンに紐づくユーザーが存在しない場合は 401 を投げる", async () => {
			vi.mocked(userRepository.findById).mockResolvedValue(undefined);

			await expect(refresh(TOKEN)).rejects.toMatchObject({ statusCode: 401 });
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: トークンが無効な場合のエラー内容", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(refresh(TOKEN)).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "リフレッシュトークンが無効または期限切れです",
			});
		});

		it("TC-302: 旧トークンの失効に失敗した場合のエラー内容", async () => {
			vi.mocked(refreshTokenRepository.revokeById).mockRejectedValueOnce(new Error("DB error"));

			await expect(refresh(TOKEN)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: revokeById が旧トークンの ID で1回呼ばれる", async () => {
			await refresh(TOKEN);

			expect(refreshTokenRepository.revokeById).toHaveBeenCalledTimes(1);
			expect(refreshTokenRepository.revokeById).toHaveBeenCalledWith(TOKEN_ID);
		});

		it("TC-402: 旧トークンの失効が新トークンの作成より先に呼ばれる", async () => {
			await refresh(TOKEN);

			const revokeOrder = vi.mocked(refreshTokenRepository.revokeById).mock
				.invocationCallOrder[0] as number;
			const createOrder = vi.mocked(refreshTokenRepository.create).mock
				.invocationCallOrder[0] as number;
			expect(revokeOrder).toBeLessThan(createOrder);
		});

		it("TC-403: トークンが無効な場合は失効も作成も行わない", async () => {
			vi.mocked(refreshTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(refresh(TOKEN)).rejects.toThrow();
			expect(refreshTokenRepository.revokeById).not.toHaveBeenCalled();
			expect(refreshTokenRepository.create).not.toHaveBeenCalled();
		});
	});
});
