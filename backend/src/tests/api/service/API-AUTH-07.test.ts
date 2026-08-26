import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../../db/index.js";
import {
	passwordResetTokenRepository,
	refreshTokenRepository,
	userRepository,
} from "../../../repositories/index.js";
import { resetPassword } from "../../../services/authService/API-AUTH-07.js";

// 対象サービス: resetPassword（backend/src/services/authService/API-AUTH-07.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-07.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	passwordResetTokenRepository: { findByToken: vi.fn(), markUsed: vi.fn() },
	userRepository: { findActiveByEmail: vi.fn(), updatePasswordHash: vi.fn() },
	refreshTokenRepository: { revokeActiveByUserId: vi.fn() },
}));

// トランザクションはコールバックをそのまま実行する（規約: test/api.md「注意事項」）
vi.mock("../../../db/index.js", () => ({
	db: { transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb({})) },
}));

const TOKEN = "550e8400-e29b-41d4-a716-446655440000";
const TOKEN_ID = "token-id";
const EMAIL = "test@example.com";
const USER_ID = "11111111-1111-1111-1111-111111111111";
const NEW_PASSWORD = "NewPassword1";

/** 有効なパスワードリセットトークンのレコード */
const validTokenRecord = (overrides: Record<string, unknown> = {}) =>
	({
		id: TOKEN_ID,
		email: EMAIL,
		token: TOKEN,
		expiresAt: new Date(Date.now() + 60_000),
		usedAt: null,
		revokedAt: null,
		...overrides,
	}) as never;

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(validTokenRecord());
	vi.mocked(userRepository.findActiveByEmail).mockResolvedValue({
		id: USER_ID,
		email: EMAIL,
	} as never);
	vi.mocked(db.transaction).mockImplementation(
		async (cb: (tx: unknown) => unknown) => cb({}) as never,
	);
});

describe("API-AUTH-07 resetPassword", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 有効なトークンで例外を投げずに完了する", async () => {
			await expect(resetPassword(TOKEN, NEW_PASSWORD)).resolves.toBeUndefined();
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: トークンが存在しない場合は 401 を投げる", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-102: トークンが失効済みの場合は 401 を投げる", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ revokedAt: new Date() }),
			);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-103: トークンが使用済みの場合は 401 を投げる", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ usedAt: new Date() }),
			);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-104: トークンが期限切れの場合は 401 を投げる", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
			);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-105: 対応するユーザーが存在しない場合は 404 を投げる", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({ statusCode: 404 });
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: トークンが無効な場合のエラー内容", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "トークンが無効または期限切れです",
			});
		});

		it("TC-302: ユーザーが存在しない場合のエラー内容", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({
				statusCode: 404,
				code: "NOT_FOUND",
				message: "ユーザーが見つかりません",
			});
		});

		it("TC-303: トランザクション内の更新に失敗した場合のエラー内容", async () => {
			vi.mocked(userRepository.updatePasswordHash).mockRejectedValueOnce(new Error("DB error"));

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: updatePasswordHash がハッシュ化済みパスワードで1回呼ばれる", async () => {
			await resetPassword(TOKEN, NEW_PASSWORD);

			expect(userRepository.updatePasswordHash).toHaveBeenCalledTimes(1);
			const [userId, hashed] = vi.mocked(userRepository.updatePasswordHash).mock.calls[0] ?? [];
			expect(userId).toBe(USER_ID);
			expect(hashed).not.toBe(NEW_PASSWORD);
			expect((hashed as string).startsWith("$2")).toBe(true);
		});

		it("TC-402: markUsed がトークンの ID で1回呼ばれる", async () => {
			await resetPassword(TOKEN, NEW_PASSWORD);

			expect(passwordResetTokenRepository.markUsed).toHaveBeenCalledTimes(1);
			expect(vi.mocked(passwordResetTokenRepository.markUsed).mock.calls[0]?.[0]).toBe(TOKEN_ID);
		});

		it("TC-403: revokeActiveByUserId が対象ユーザーの ID で1回呼ばれる", async () => {
			await resetPassword(TOKEN, NEW_PASSWORD);

			expect(refreshTokenRepository.revokeActiveByUserId).toHaveBeenCalledTimes(1);
			expect(vi.mocked(refreshTokenRepository.revokeActiveByUserId).mock.calls[0]?.[0]).toBe(
				USER_ID,
			);
		});

		it("TC-404: トークンが無効な場合は3つの更新をいずれも行わない", async () => {
			vi.mocked(passwordResetTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(resetPassword(TOKEN, NEW_PASSWORD)).rejects.toThrow();
			expect(userRepository.updatePasswordHash).not.toHaveBeenCalled();
			expect(passwordResetTokenRepository.markUsed).not.toHaveBeenCalled();
			expect(refreshTokenRepository.revokeActiveByUserId).not.toHaveBeenCalled();
		});
	});
});
