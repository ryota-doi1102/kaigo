import { beforeEach, describe, expect, it, vi } from "vitest";
import { passwordResetTokenRepository, userRepository } from "../../../repositories/index.js";
import { requestPasswordReset } from "../../../services/authService/API-AUTH-06.js";

// 対象サービス: requestPasswordReset（backend/src/services/authService/API-AUTH-06.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-06.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	userRepository: { findActiveByEmail: vi.fn() },
	passwordResetTokenRepository: { revokeActiveByEmail: vi.fn(), create: vi.fn() },
}));

const EMAIL = "test@example.com";
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(userRepository.findActiveByEmail).mockResolvedValue({
		id: "11111111-1111-1111-1111-111111111111",
		email: EMAIL,
	} as never);
	vi.mocked(passwordResetTokenRepository.create).mockImplementation(
		async (values) => ({ id: "token-id", usedAt: null, revokedAt: null, ...values }) as never,
	);
});

describe("API-AUTH-06 requestPasswordReset", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 登録済みのメールアドレスで保存されたトークンが返る", async () => {
			const result = await requestPasswordReset(EMAIL);

			const created = vi.mocked(passwordResetTokenRepository.create).mock.calls[0]?.[0];
			expect(result.token).toBe(created?.token);
			expect(result.token).toMatch(UUID_V4);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: ユーザーが存在しない場合は 404 を投げる", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(requestPasswordReset(EMAIL)).rejects.toMatchObject({ statusCode: 404 });
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: ユーザーが存在しない場合のエラー内容", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(requestPasswordReset(EMAIL)).rejects.toMatchObject({
				statusCode: 404,
				code: "NOT_FOUND",
				message: "このメールアドレスのユーザーが見つかりません",
			});
		});

		it("TC-302: create が undefined を返す場合のエラー内容", async () => {
			vi.mocked(passwordResetTokenRepository.create).mockResolvedValue(undefined);

			await expect(requestPasswordReset(EMAIL)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: revokeActiveByEmail が対象メールアドレスで1回呼ばれる", async () => {
			await requestPasswordReset(EMAIL);

			expect(passwordResetTokenRepository.revokeActiveByEmail).toHaveBeenCalledTimes(1);
			expect(passwordResetTokenRepository.revokeActiveByEmail).toHaveBeenCalledWith(EMAIL);
		});

		it("TC-402: create が email・UUID v4 のトークン・24時間後の expiresAt で1回呼ばれる", async () => {
			const before = Date.now();
			await requestPasswordReset(EMAIL);
			const after = Date.now();

			expect(passwordResetTokenRepository.create).toHaveBeenCalledTimes(1);
			const values = vi.mocked(passwordResetTokenRepository.create).mock.calls[0]?.[0];
			expect(values?.email).toBe(EMAIL);
			expect(values?.token).toMatch(UUID_V4);
			const day = 24 * 60 * 60 * 1000;
			expect((values?.expiresAt as Date).getTime()).toBeGreaterThanOrEqual(before + day);
			expect((values?.expiresAt as Date).getTime()).toBeLessThanOrEqual(after + day);
		});

		it("TC-403: ユーザー検索が既存トークンの失効より先に呼ばれる", async () => {
			await requestPasswordReset(EMAIL);

			const findOrder = vi.mocked(userRepository.findActiveByEmail).mock
				.invocationCallOrder[0] as number;
			const revokeOrder = vi.mocked(passwordResetTokenRepository.revokeActiveByEmail).mock
				.invocationCallOrder[0] as number;
			expect(findOrder).toBeLessThan(revokeOrder);
		});

		it("TC-404: ユーザーが存在しない場合は失効も作成も行わない", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(requestPasswordReset(EMAIL)).rejects.toThrow();
			expect(passwordResetTokenRepository.revokeActiveByEmail).not.toHaveBeenCalled();
			expect(passwordResetTokenRepository.create).not.toHaveBeenCalled();
		});
	});
});
