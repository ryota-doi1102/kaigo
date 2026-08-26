import { describe, expect, it } from "vitest";
import { users } from "../../../db/schema.js";
import { getColumn } from "./_schemaHelpers.js";

// 対象テーブル: users（backend/src/db/schema/DB-AUTH-01.ts）
// 仕様書: docs/tests/db/schema/AUTH/DB-AUTH-01.md
describe("DB-AUTH-01 users スキーマ制約", () => {
	describe("NOT NULL 制約（001〜099）", () => {
		it("TC-001: email が NOT NULL 制約を持つこと", () => {
			expect(getColumn(users, "email").notNull).toBe(true);
		});

		it("TC-002: email がデフォルト値を持たないこと", () => {
			const email = getColumn(users, "email");
			expect(email.notNull).toBe(true);
			expect(email.hasDefault).toBe(false);
		});

		it("TC-003: password_hash が NOT NULL 制約を持つこと", () => {
			expect(getColumn(users, "password_hash").notNull).toBe(true);
		});

		it("TC-004: password_hash がデフォルト値を持たないこと", () => {
			const passwordHash = getColumn(users, "password_hash");
			expect(passwordHash.notNull).toBe(true);
			expect(passwordHash.hasDefault).toBe(false);
		});

		it("TC-005: role が NOT NULL 制約を持つこと", () => {
			expect(getColumn(users, "role").notNull).toBe(true);
		});

		it("TC-006: created_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(users, "created_at").notNull).toBe(true);
		});

		it("TC-007: updated_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(users, "updated_at").notNull).toBe(true);
		});
	});

	describe("一意制約（100〜199）", () => {
		it("TC-101: email が一意制約を持つこと", () => {
			expect(getColumn(users, "email").isUnique).toBe(true);
		});
	});

	describe("デフォルト値・自動設定（200〜299）", () => {
		it("TC-201: id が主キーかつ自動採番（UUID）されること", () => {
			const id = getColumn(users, "id");
			expect(id.primary).toBe(true);
			expect(id.hasDefault).toBe(true);
		});

		it("TC-202: role のデフォルト値が MEMBER であること", () => {
			const role = getColumn(users, "role");
			expect(role.hasDefault).toBe(true);
			expect(role.default).toBe("MEMBER");
		});

		it("TC-203: created_at がデフォルト値（現在時刻）を持つこと", () => {
			expect(getColumn(users, "created_at").hasDefault).toBe(true);
		});

		it("TC-204: updated_at がデフォルト値（現在時刻）を持つこと", () => {
			expect(getColumn(users, "updated_at").hasDefault).toBe(true);
		});

		it("TC-205: updated_at が更新時に自動設定されること", () => {
			expect(typeof getColumn(users, "updated_at").onUpdateFn).toBe("function");
		});
	});

	describe("Enum 制約（400〜499）", () => {
		it("TC-401: role の Enum 定義値が ADMIN / MEMBER のみであること", () => {
			const role = getColumn(users, "role");
			expect(role.enumValues).toEqual(["ADMIN", "MEMBER"]);
		});
	});
});
