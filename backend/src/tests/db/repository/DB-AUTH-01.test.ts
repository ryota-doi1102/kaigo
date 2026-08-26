import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../db/index.js";
import { users } from "../../../db/schema.js";
import { userRepository } from "../../../repositories/index.js";

// 対象リポジトリ: userRepository（backend/src/repositories/userRepository.ts）
// 仕様書: docs/tests/db/repository/AUTH/DB-AUTH-01.md

/** 必須項目のみを含む最小有効なユーザー */
const MIN_USER = {
	email: "user@example.com",
	passwordHash: "hashed_password",
	role: "MEMBER",
} as const;

beforeEach(async () => {
	// refresh_tokens は users への FK（cascade）を持つため、users の削除に連動して消える
	await db.delete(users);
});

describe("DB-AUTH-01 userRepository", () => {
	describe("取得系（001〜099）", () => {
		it("TC-001: findActiveByEmail はメールアドレスが一致するユーザーを返す", async () => {
			await db.insert(users).values(MIN_USER);

			const user = await userRepository.findActiveByEmail(MIN_USER.email);

			expect(user?.email).toBe(MIN_USER.email);
		});

		it("TC-002: findActiveByEmail はメールアドレスが一致しない場合 undefined を返す", async () => {
			await db.insert(users).values(MIN_USER);

			const user = await userRepository.findActiveByEmail("other@example.com");

			expect(user).toBeUndefined();
		});

		it("TC-003: findByEmail はメールアドレスが一致するユーザーを返す", async () => {
			await db.insert(users).values(MIN_USER);

			const user = await userRepository.findByEmail(MIN_USER.email);

			expect(user?.email).toBe(MIN_USER.email);
		});

		it("TC-004: findByEmail はメールアドレスが一致しない場合 undefined を返す", async () => {
			await db.insert(users).values(MIN_USER);

			const user = await userRepository.findByEmail("other@example.com");

			expect(user).toBeUndefined();
		});

		it("TC-005: findById は ID が一致するユーザーを返す", async () => {
			const [inserted] = await db.insert(users).values(MIN_USER).returning();
			if (!inserted) throw new Error("テストデータの作成に失敗した");

			const user = await userRepository.findById(inserted.id);

			expect(user?.id).toBe(inserted.id);
		});

		it("TC-006: findById は ID が一致しない場合 undefined を返す", async () => {
			await db.insert(users).values(MIN_USER);

			const user = await userRepository.findById("00000000-0000-4000-8000-000000000000");

			expect(user).toBeUndefined();
		});
	});

	describe("絞り込み条件（100〜199）", () => {
		it("TC-101: findActiveByEmail は退会済みユーザーを返さない", async () => {
			await db.insert(users).values({ ...MIN_USER, deletedAt: new Date() });

			const user = await userRepository.findActiveByEmail(MIN_USER.email);

			expect(user).toBeUndefined();
		});

		it("TC-102: findByEmail は退会済みユーザーも返す", async () => {
			await db.insert(users).values({ ...MIN_USER, deletedAt: new Date() });

			const user = await userRepository.findByEmail(MIN_USER.email);

			expect(user?.email).toBe(MIN_USER.email);
			expect(user?.deletedAt).not.toBeNull();
		});
	});

	describe("登録・更新（200〜299）", () => {
		it("TC-201: create は指定した値を保存し、作成したレコードを返す", async () => {
			const created = await userRepository.create({ ...MIN_USER, role: "ADMIN" });

			expect(created?.email).toBe(MIN_USER.email);
			expect(created?.passwordHash).toBe(MIN_USER.passwordHash);
			expect(created?.role).toBe("ADMIN");

			const saved = await userRepository.findByEmail(MIN_USER.email);
			expect(saved?.role).toBe("ADMIN");
		});

		it("TC-202: create で作成したレコードに自動設定カラムの値が入る", async () => {
			const created = await userRepository.create(MIN_USER);

			expect(created?.id).toEqual(expect.any(String));
			expect(created?.createdAt).toBeInstanceOf(Date);
			expect(created?.updatedAt).toBeInstanceOf(Date);
			expect(created?.deletedAt).toBeNull();
		});

		it("TC-203: updatePasswordHash は対象ユーザーのパスワードハッシュを更新する", async () => {
			const created = await userRepository.create(MIN_USER);
			if (!created) throw new Error("テストデータの作成に失敗した");

			await userRepository.updatePasswordHash(created.id, "new_hashed_password");

			const updated = await userRepository.findById(created.id);
			expect(updated?.passwordHash).toBe("new_hashed_password");
		});

		it("TC-204: updatePasswordHash は対象外のユーザーを更新しない", async () => {
			const target = await userRepository.create(MIN_USER);
			const other = await userRepository.create({ ...MIN_USER, email: "other@example.com" });
			if (!target || !other) throw new Error("テストデータの作成に失敗した");

			await userRepository.updatePasswordHash(target.id, "new_hashed_password");

			const untouched = await userRepository.findById(other.id);
			expect(untouched?.passwordHash).toBe(MIN_USER.passwordHash);
		});

		it("TC-205: updatePasswordHash 実行時に updated_at が自動更新される", async () => {
			// 同一ミリ秒での比較を避けるため、更新前の日時を明示的に過去にしておく
			const before = new Date(Date.now() - 60 * 1000);
			const [inserted] = await db
				.insert(users)
				.values({ ...MIN_USER, updatedAt: before })
				.returning();
			if (!inserted) throw new Error("テストデータの作成に失敗した");

			await userRepository.updatePasswordHash(inserted.id, "new_hashed_password");

			const updated = await userRepository.findById(inserted.id);
			expect(updated?.updatedAt.getTime()).toBeGreaterThan(before.getTime());
		});
	});

	describe("トランザクション（300〜399）", () => {
		it("TC-301: トランザクション内で例外が発生すると create がロールバックされる", async () => {
			await expect(
				db.transaction(async (tx) => {
					await userRepository.create(MIN_USER, tx);
					throw new Error("意図的なロールバック");
				}),
			).rejects.toThrow("意図的なロールバック");

			const rows = await db.select().from(users).where(eq(users.email, MIN_USER.email));
			expect(rows).toHaveLength(0);
		});
	});
});
