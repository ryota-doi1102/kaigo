import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../db/index.js";
import { signupTokens } from "../../../db/schema.js";
import { signupTokenRepository } from "../../../repositories/index.js";

// 対象リポジトリ: signupTokenRepository（backend/src/repositories/signupTokenRepository.ts）
// 仕様書: docs/tests/db/repository/AUTH/DB-AUTH-02.md

/** 必須項目のみを含む最小有効なサインアップトークン */
const MIN_TOKEN = {
	email: "user@example.com",
	token: "signup-token-001",
	expiresAt: new Date(Date.now() + 60 * 60 * 1000),
};

beforeEach(async () => {
	await db.delete(signupTokens);
});

describe("DB-AUTH-02 signupTokenRepository", () => {
	describe("取得系（001〜099）", () => {
		it("TC-001: findByToken はトークン文字列が一致するレコードを返す", async () => {
			await db.insert(signupTokens).values(MIN_TOKEN);

			const record = await signupTokenRepository.findByToken(MIN_TOKEN.token);

			expect(record?.token).toBe(MIN_TOKEN.token);
			expect(record?.email).toBe(MIN_TOKEN.email);
		});

		it("TC-002: findByToken はトークン文字列が一致しない場合 undefined を返す", async () => {
			await db.insert(signupTokens).values(MIN_TOKEN);

			const record = await signupTokenRepository.findByToken("unknown-token");

			expect(record).toBeUndefined();
		});
	});

	describe("絞り込み条件（100〜199）", () => {
		it("TC-101: findByToken は失効済み・使用済みのトークンも返す", async () => {
			await db.insert(signupTokens).values({
				...MIN_TOKEN,
				expiresAt: new Date(Date.now() - 1000),
				usedAt: new Date(),
				revokedAt: new Date(),
			});

			const record = await signupTokenRepository.findByToken(MIN_TOKEN.token);

			expect(record?.token).toBe(MIN_TOKEN.token);
		});

		it("TC-102: revokeActiveByEmail は別メールアドレスのトークンを失効させない", async () => {
			await db.insert(signupTokens).values(MIN_TOKEN);
			await db.insert(signupTokens).values({
				...MIN_TOKEN,
				email: "other@example.com",
				token: "signup-token-002",
			});

			await signupTokenRepository.revokeActiveByEmail(MIN_TOKEN.email);

			const other = await signupTokenRepository.findByToken("signup-token-002");
			expect(other?.revokedAt).toBeNull();
		});

		it("TC-103: revokeActiveByEmail は失効済みトークンの revokedAt を上書きしない", async () => {
			const revokedAt = new Date(Date.now() - 60 * 60 * 1000);
			await db.insert(signupTokens).values({ ...MIN_TOKEN, revokedAt });

			await signupTokenRepository.revokeActiveByEmail(MIN_TOKEN.email);

			const record = await signupTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record?.revokedAt).toEqual(revokedAt);
		});
	});

	describe("登録・更新（200〜299）", () => {
		it("TC-201: create は指定した値を保存し、作成したレコードを返す", async () => {
			const created = await signupTokenRepository.create(MIN_TOKEN);

			expect(created?.email).toBe(MIN_TOKEN.email);
			expect(created?.token).toBe(MIN_TOKEN.token);
			expect(created?.expiresAt).toEqual(MIN_TOKEN.expiresAt);
			expect(created?.usedAt).toBeNull();
			expect(created?.revokedAt).toBeNull();
		});

		it("TC-202: revokeActiveByEmail は同一メールアドレスの未失効トークンをすべて失効させる", async () => {
			await db.insert(signupTokens).values(MIN_TOKEN);
			await db.insert(signupTokens).values({ ...MIN_TOKEN, token: "signup-token-002" });

			await signupTokenRepository.revokeActiveByEmail(MIN_TOKEN.email);

			const rows = await db
				.select()
				.from(signupTokens)
				.where(eq(signupTokens.email, MIN_TOKEN.email));
			expect(rows).toHaveLength(2);
			for (const row of rows) {
				expect(row.revokedAt).not.toBeNull();
			}
		});

		it("TC-203: markUsed は対象トークンに usedAt を設定する", async () => {
			const created = await signupTokenRepository.create(MIN_TOKEN);
			if (!created) throw new Error("テストデータの作成に失敗した");

			await signupTokenRepository.markUsed(created.id);

			const record = await signupTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record?.usedAt).not.toBeNull();
		});

		it("TC-204: markUsed は対象外のトークンを更新しない", async () => {
			const target = await signupTokenRepository.create(MIN_TOKEN);
			const other = await signupTokenRepository.create({
				...MIN_TOKEN,
				token: "signup-token-002",
			});
			if (!target || !other) throw new Error("テストデータの作成に失敗した");

			await signupTokenRepository.markUsed(target.id);

			const untouched = await signupTokenRepository.findByToken("signup-token-002");
			expect(untouched?.usedAt).toBeNull();
		});
	});

	describe("トランザクション（300〜399）", () => {
		it("TC-301: トランザクション内で例外が発生すると create がロールバックされる", async () => {
			await expect(
				db.transaction(async (tx) => {
					await signupTokenRepository.create(MIN_TOKEN, tx);
					throw new Error("意図的なロールバック");
				}),
			).rejects.toThrow("意図的なロールバック");

			const record = await signupTokenRepository.findByToken(MIN_TOKEN.token);
			expect(record).toBeUndefined();
		});
	});
});
