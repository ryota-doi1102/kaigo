import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../db/index.js";
import { refreshTokens, users } from "../../../db/schema.js";
import { refreshTokenRepository } from "../../../repositories/index.js";

// 対象リポジトリ: refreshTokenRepository（backend/src/repositories/refreshTokenRepository.ts）
// 仕様書: docs/tests/db/repository/AUTH/DB-AUTH-03.md

/** 必須項目のみを含む最小有効なユーザー（refresh_tokens の FK 先） */
const MIN_USER = {
	email: "user@example.com",
	passwordHash: "hashed_password",
	role: "MEMBER",
} as const;

/** 必須項目のみを含む最小有効なリフレッシュトークン（userId は各テストで補う） */
const MIN_TOKEN = {
	token: "refresh-token-001",
	expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
};

/** FK 先のユーザーを作成して ID を返す */
const createUser = async (email: string): Promise<string> => {
	const [user] = await db
		.insert(users)
		.values({ ...MIN_USER, email })
		.returning();
	if (!user) throw new Error("テストデータの作成に失敗した");
	return user.id;
};

beforeEach(async () => {
	// FK の親子関係に合わせて子テーブルから削除する
	await db.delete(refreshTokens);
	await db.delete(users);
});

describe("DB-AUTH-03 refreshTokenRepository", () => {
	describe("取得系（001〜099）", () => {
		it("TC-001: findByToken はトークン文字列が一致するレコードを返す", async () => {
			const userId = await createUser(MIN_USER.email);
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId });

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);

			expect(record?.token).toBe(MIN_TOKEN.token);
			expect(record?.userId).toBe(userId);
		});

		it("TC-002: findByToken はトークン文字列が一致しない場合 undefined を返す", async () => {
			const userId = await createUser(MIN_USER.email);
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId });

			const record = await refreshTokenRepository.findByToken("unknown-token");

			expect(record).toBeUndefined();
		});
	});

	describe("絞り込み条件（100〜199）", () => {
		it("TC-101: findByToken は失効済みのトークンも返す", async () => {
			const userId = await createUser(MIN_USER.email);
			await db.insert(refreshTokens).values({
				...MIN_TOKEN,
				userId,
				expiresAt: new Date(Date.now() - 1000),
				revokedAt: new Date(),
			});

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);

			expect(record?.token).toBe(MIN_TOKEN.token);
		});

		it("TC-102: revokeActiveByUserId は別ユーザーのトークンを失効させない", async () => {
			const userId = await createUser(MIN_USER.email);
			const otherUserId = await createUser("other@example.com");
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId });
			await db.insert(refreshTokens).values({
				...MIN_TOKEN,
				userId: otherUserId,
				token: "refresh-token-002",
			});

			await refreshTokenRepository.revokeActiveByUserId(userId);

			const other = await refreshTokenRepository.findByToken("refresh-token-002");
			expect(other?.revokedAt).toBeNull();
		});

		it("TC-103: revokeActiveByUserId は失効済みトークンの revokedAt を上書きしない", async () => {
			const userId = await createUser(MIN_USER.email);
			const revokedAt = new Date(Date.now() - 60 * 60 * 1000);
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId, revokedAt });

			await refreshTokenRepository.revokeActiveByUserId(userId);

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record?.revokedAt).toEqual(revokedAt);
		});
	});

	describe("登録・更新（200〜299）", () => {
		it("TC-201: create は指定した値を保存する", async () => {
			const userId = await createUser(MIN_USER.email);

			await refreshTokenRepository.create({ ...MIN_TOKEN, userId });

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record?.userId).toBe(userId);
			expect(record?.expiresAt).toEqual(MIN_TOKEN.expiresAt);
			expect(record?.revokedAt).toBeNull();
		});

		it("TC-202: revokeById は対象トークンに revokedAt を設定する", async () => {
			const userId = await createUser(MIN_USER.email);
			const [inserted] = await db
				.insert(refreshTokens)
				.values({ ...MIN_TOKEN, userId })
				.returning();
			if (!inserted) throw new Error("テストデータの作成に失敗した");

			await refreshTokenRepository.revokeById(inserted.id);

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record?.revokedAt).not.toBeNull();
		});

		it("TC-203: revokeById は対象外のトークンを更新しない", async () => {
			const userId = await createUser(MIN_USER.email);
			const [target] = await db
				.insert(refreshTokens)
				.values({ ...MIN_TOKEN, userId })
				.returning();
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId, token: "refresh-token-002" });
			if (!target) throw new Error("テストデータの作成に失敗した");

			await refreshTokenRepository.revokeById(target.id);

			const other = await refreshTokenRepository.findByToken("refresh-token-002");
			expect(other?.revokedAt).toBeNull();
		});

		it("TC-204: revokeActiveByUserId は同一ユーザーの未失効トークンをすべて失効させる", async () => {
			const userId = await createUser(MIN_USER.email);
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId });
			await db.insert(refreshTokens).values({ ...MIN_TOKEN, userId, token: "refresh-token-002" });

			await refreshTokenRepository.revokeActiveByUserId(userId);

			const rows = await db.select().from(refreshTokens).where(eq(refreshTokens.userId, userId));
			expect(rows).toHaveLength(2);
			for (const row of rows) {
				expect(row.revokedAt).not.toBeNull();
			}
		});
	});

	describe("トランザクション（300〜399）", () => {
		it("TC-301: トランザクション内で例外が発生すると create がロールバックされる", async () => {
			const userId = await createUser(MIN_USER.email);

			await expect(
				db.transaction(async (tx) => {
					await refreshTokenRepository.create({ ...MIN_TOKEN, userId }, tx);
					throw new Error("意図的なロールバック");
				}),
			).rejects.toThrow("意図的なロールバック");

			const record = await refreshTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record).toBeUndefined();
		});
	});
});
