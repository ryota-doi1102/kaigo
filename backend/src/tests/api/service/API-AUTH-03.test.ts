import { hash } from "bcryptjs";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshTokenRepository, userRepository } from "../../../repositories/index.js";
import { signin } from "../../../services/authService/API-AUTH-03.js";

// 対象サービス: signin（backend/src/services/authService/API-AUTH-03.ts）
// 仕様書: docs/tests/api/service/AUTH/API-AUTH-03.md

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

vi.mock("../../../repositories/index.js", () => ({
	userRepository: { findActiveByEmail: vi.fn() },
	refreshTokenRepository: { create: vi.fn() },
}));

const EMAIL = "test@example.com";
const PASSWORD = "Password1";
const USER_ID = "11111111-1111-1111-1111-111111111111";

/** bcrypt は実物を使う（規約: test/api.md「注意事項」） */
let passwordHash: string;

beforeEach(async () => {
	vi.clearAllMocks();
	vi.stubEnv("JWT_SECRET", "test-secret");
	passwordHash ??= await hash(PASSWORD, 4);
	vi.mocked(userRepository.findActiveByEmail).mockResolvedValue({
		id: USER_ID,
		email: EMAIL,
		role: "MEMBER",
		passwordHash,
	} as never);
	vi.mocked(refreshTokenRepository.create).mockResolvedValue(undefined as never);
});

afterAll(() => {
	vi.unstubAllEnvs();
});

describe("API-AUTH-03 signin", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 正しいメールアドレスとパスワードでトークンの組が返る", async () => {
			const result = await signin(EMAIL, PASSWORD);

			expect(result).toHaveProperty("accessToken");
			expect(result).toHaveProperty("refreshToken");
		});

		it("TC-002: accessToken が JWT 形式である", async () => {
			const result = await signin(EMAIL, PASSWORD);

			expect(result.accessToken.split(".")).toHaveLength(3);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: ユーザーが存在しない場合は 401 を投げる", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(signin(EMAIL, PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
		});

		it("TC-102: パスワードが一致しない場合は 401 を投げる", async () => {
			await expect(signin(EMAIL, "WrongPassword1")).rejects.toMatchObject({ statusCode: 401 });
		});
	});

	describe("例外（300〜399）", () => {
		it("TC-301: ユーザーが存在しない場合のエラー内容", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(signin(EMAIL, PASSWORD)).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "メールアドレスまたはパスワードが正しくありません",
			});
		});

		it("TC-302: パスワードが一致しない場合のエラー内容（ユーザー不在と同一）", async () => {
			await expect(signin(EMAIL, "WrongPassword1")).rejects.toMatchObject({
				statusCode: 401,
				code: "UNAUTHORIZED",
				message: "メールアドレスまたはパスワードが正しくありません",
			});
		});

		it("TC-303: リフレッシュトークンの保存に失敗した場合のエラー内容", async () => {
			vi.mocked(refreshTokenRepository.create).mockRejectedValueOnce(new Error("DB error"));

			await expect(signin(EMAIL, PASSWORD)).rejects.toMatchObject({
				statusCode: 500,
				code: "INTERNAL_SERVER_ERROR",
				message: "予期せぬエラーが発生しました",
			});
		});
	});

	describe("副作用（400〜499）", () => {
		it("TC-401: refreshTokenRepository.create が対象ユーザーの ID で1回呼ばれる", async () => {
			await signin(EMAIL, PASSWORD);

			expect(refreshTokenRepository.create).toHaveBeenCalledTimes(1);
			expect(vi.mocked(refreshTokenRepository.create).mock.calls[0]?.[0].userId).toBe(USER_ID);
		});

		it("TC-402: ユーザーが存在しない場合はリフレッシュトークンを作成しない", async () => {
			vi.mocked(userRepository.findActiveByEmail).mockResolvedValue(undefined);

			await expect(signin(EMAIL, PASSWORD)).rejects.toThrow();
			expect(refreshTokenRepository.create).not.toHaveBeenCalled();
		});

		it("TC-403: パスワードが一致しない場合はリフレッシュトークンを作成しない", async () => {
			await expect(signin(EMAIL, "WrongPassword1")).rejects.toThrow();
			expect(refreshTokenRepository.create).not.toHaveBeenCalled();
		});
	});
});
