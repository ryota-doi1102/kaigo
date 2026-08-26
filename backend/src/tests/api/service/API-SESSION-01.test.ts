import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../../middleware/auth.js";
import { getSession } from "../../../services/sessionService/API-SESSION-01.js";

// 対象サービス: getSession（backend/src/services/sessionService/API-SESSION-01.ts）
// 仕様書: docs/tests/api/service/SESSION/API-SESSION-01.md
// リポジトリを使わないため、モックはロガーのみ

vi.mock("../../../lib/logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
	initLogger: vi.fn(),
}));

const USER_ID = "11111111-1111-1111-1111-111111111111";
const EMAIL = "test@example.com";

const authUser = (overrides: Partial<AuthUser> = {}): AuthUser =>
	({ userId: USER_ID, email: EMAIL, role: "MEMBER", ...overrides }) as AuthUser;

beforeEach(() => {
	vi.clearAllMocks();
});

describe("API-SESSION-01 getSession", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 認証コンテキストの値がそのまま返る", () => {
			const result = getSession(authUser());

			expect(result).toEqual({ id: USER_ID, email: EMAIL, role: "MEMBER" });
		});

		it("TC-002: 戻り値のキーが id・email・role の3つだけである", () => {
			const result = getSession({ ...authUser(), extra: "ignored" } as AuthUser);

			expect(Object.keys(result).sort()).toEqual(["email", "id", "role"]);
		});
	});

	describe("分岐（100〜299）", () => {
		it("TC-101: role が ADMIN の場合もそのまま返る", () => {
			const result = getSession(authUser({ role: "ADMIN" }));

			expect(result.role).toBe("ADMIN");
		});
	});
});
