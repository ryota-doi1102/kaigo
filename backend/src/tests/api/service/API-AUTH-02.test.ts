import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../../db/index.js";
import { signupTokenRepository, userRepository } from "../../../repositories/index.js";
import { signup } from "../../../services/authService/API-AUTH-02.js";

// 対象サービス: signup（backend/src/services/authService/API-AUTH-02.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-02.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	signupTokenRepository: { findByToken: vi.fn(), markUsed: vi.fn() },
	userRepository: { findByEmail: vi.fn(), create: vi.fn() },
	refreshTokenRepository: { create: vi.fn() },
}));

// トランザクションはコールバックをそのまま実行する（規約: test/api.md「注意事項」）
vi.mock("../../../db/index.js", () => ({
	db: { transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb({})) },
}));

const TOKEN = "550e8400-e29b-41d4-a716-446655440000";
const EMAIL = "test@example.com";
const PASSWORD = "Password1";
const USER_ID = "11111111-1111-1111-1111-111111111111";

/** 有効なサインアップトークンのレコード */
const validTokenRecord = (overrides: Record<string, unknown> = {}) =>
	({
		id: "token-id",
		email: EMAIL,
		token: TOKEN,
		expiresAt: new Date(Date.now() + 60_000),
		usedAt: null,
		revokedAt: null,
		...overrides,
	}) as never;

const createdUser = { id: USER_ID, email: EMAIL, role: "MEMBER" } as never;

beforeEach(() => {
	vi.clearAllMocks();
	vi.stubEnv("JWT_SECRET", "test-secret");
	vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(validTokenRecord());
	vi.mocked(userRepository.findByEmail).mockResolvedValue(undefined);
	vi.mocked(userRepository.create).mockResolvedValue(createdUser);
	vi.mocked(db.transaction).mockImplementation(
		async (cb: (tx: unknown) => unknown) => cb({}) as never,
	);
});

afterAll(() => {
	vi.unstubAllEnvs();
});

describe("API-AUTH-02 signup", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 有効なトークンと未登録のメールアドレスでアクセストークンが返る", async () => {
			const result = await signup(TOKEN, EMAIL, PASSWORD, "MEMBER");

			expect(result.accessToken.split(".")).toHaveLength(3);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: トークンが存在しない場合は 401 を投げる", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
			});
		});

		it("TC-102: トークンが失効済みの場合は 401 を投げる", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ revokedAt: new Date() }),
			);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
			});
		});

		it("TC-103: トークンが使用済みの場合は 401 を投げる", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ usedAt: new Date() }),
			);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
			});
		});

		it("TC-104: トークンが期限切れの場合は 401 を投げる", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
			);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
			});
		});

		it("TC-105: トークンのメールアドレスがリクエストと一致しない場合は 401 を投げる", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(
				validTokenRecord({ email: "other@example.com" }),
			);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
			});
		});

		it("TC-106: 有効なトークンでメールアドレスも一致する場合は処理を継続する", async () => {
			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).resolves.toHaveProperty("accessToken");
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: トークンが無効な場合のエラー内容", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "トークンが無効または期限切れです",
			});
		});

		it("TC-302: メールアドレスが既に登録済みの場合のエラー内容", async () => {
			vi.mocked(userRepository.findByEmail).mockResolvedValue({ id: USER_ID } as never);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 409,
				code: "CONFLICT",
				message: "このメールアドレスは既に登録済みです",
			});
		});

		it("TC-303: ユーザー作成が undefined を返す場合のエラー内容", async () => {
			vi.mocked(userRepository.create).mockResolvedValue(undefined);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: userRepository.create がハッシュ化済みパスワードで1回呼ばれる", async () => {
			await signup(TOKEN, EMAIL, PASSWORD, "MEMBER");

			expect(userRepository.create).toHaveBeenCalledTimes(1);
			const values = vi.mocked(userRepository.create).mock.calls[0]?.[0];
			expect(values?.email).toBe(EMAIL);
			expect(values?.role).toBe("MEMBER");
			expect(values?.passwordHash).not.toBe(PASSWORD);
			expect(values?.passwordHash.startsWith("$2")).toBe(true);
		});

		it("TC-402: markUsed がトークンの ID で1回呼ばれる", async () => {
			await signup(TOKEN, EMAIL, PASSWORD, "MEMBER");

			expect(signupTokenRepository.markUsed).toHaveBeenCalledTimes(1);
			expect(vi.mocked(signupTokenRepository.markUsed).mock.calls[0]?.[0]).toBe("token-id");
		});

		it("TC-403: トークンが無効な場合はユーザーを作成しない", async () => {
			vi.mocked(signupTokenRepository.findByToken).mockResolvedValue(undefined);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toThrow();
			expect(userRepository.create).not.toHaveBeenCalled();
		});

		it("TC-404: メールアドレスが重複する場合はユーザー作成もトークン使用済み更新も行わない", async () => {
			vi.mocked(userRepository.findByEmail).mockResolvedValue({ id: USER_ID } as never);

			await expect(signup(TOKEN, EMAIL, PASSWORD, "MEMBER")).rejects.toThrow();
			expect(userRepository.create).not.toHaveBeenCalled();
			expect(signupTokenRepository.markUsed).not.toHaveBeenCalled();
		});
	});
});
