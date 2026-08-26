import { beforeEach, describe, expect, it, vi } from "vitest";
import { signupTokenRepository } from "../../../repositories/index.js";
import { requestSignup } from "../../../services/authService/API-AUTH-01.js";

// 対象サービス: requestSignup（backend/src/services/authService/API-AUTH-01.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-01.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	signupTokenRepository: {
		revokeActiveByEmail: vi.fn(),
		create: vi.fn(),
	},
}));

const EMAIL = "test@example.com";
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** create が受け取った値をそのまま返す（実装のリポジトリと同じ形） */
const echoCreated = () => {
	vi.mocked(signupTokenRepository.create).mockImplementation(
		async (values) => ({ id: "token-id", usedAt: null, revokedAt: null, ...values }) as never,
	);
};

describe("API-AUTH-01 requestSignup", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		echoCreated();
	});

	describe("正常系（001〜099）", () => {
		it("TC-001: 有効なメールアドレスで実行すると保存されたトークンが返る", async () => {
			const result = await requestSignup(EMAIL);

			const created = vi.mocked(signupTokenRepository.create).mock.calls[0]?.[0];
			expect(result.token).toBe(created?.token);
			expect(result.token).toMatch(UUID_V4);
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: create が undefined を返すと 500 を投げる", async () => {
			vi.mocked(signupTokenRepository.create).mockResolvedValue(undefined);

			await expect(requestSignup(EMAIL)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: 既存トークンの失効が対象メールアドレスで1回呼ばれる", async () => {
			await requestSignup(EMAIL);

			expect(signupTokenRepository.revokeActiveByEmail).toHaveBeenCalledTimes(1);
			expect(signupTokenRepository.revokeActiveByEmail).toHaveBeenCalledWith(EMAIL);
		});

		it("TC-402: create が email・UUID v4 のトークン・expiresAt で1回呼ばれる", async () => {
			await requestSignup(EMAIL);

			expect(signupTokenRepository.create).toHaveBeenCalledTimes(1);
			const values = vi.mocked(signupTokenRepository.create).mock.calls[0]?.[0];
			expect(values?.email).toBe(EMAIL);
			expect(values?.token).toMatch(UUID_V4);
			expect(values?.expiresAt).toBeInstanceOf(Date);
		});

		it("TC-403: expiresAt が実行時刻の24時間後になっている", async () => {
			const before = Date.now();
			await requestSignup(EMAIL);
			const after = Date.now();

			const expiresAt = vi.mocked(signupTokenRepository.create).mock.calls[0]?.[0]
				.expiresAt as Date;
			const day = 24 * 60 * 60 * 1000;
			expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + day);
			expect(expiresAt.getTime()).toBeLessThanOrEqual(after + day);
		});

		it("TC-404: 既存トークンの失効が新規トークンの作成より先に呼ばれる", async () => {
			await requestSignup(EMAIL);

			const revokeOrder = vi.mocked(signupTokenRepository.revokeActiveByEmail).mock
				.invocationCallOrder[0] as number;
			const createOrder = vi.mocked(signupTokenRepository.create).mock
				.invocationCallOrder[0] as number;
			expect(revokeOrder).toBeLessThan(createOrder);
		});
	});
});
