import { describe, expect, it } from "vitest";
import { refreshTokens } from "../../../db/schema.js";
import { getColumn, getForeignKeys, getIndexes } from "./_schemaHelpers.js";

// 対象テーブル: refresh_tokens（backend/src/db/schema/DB-AUTH-03.ts）
// 仕様書: docs/tests/db/schema/AUTH/DB-AUTH-03.md
describe("DB-AUTH-03 refresh_tokens スキーマ制約", () => {
	describe("NOT NULL 制約（001〜099）", () => {
		it("TC-001: user_id が NOT NULL 制約を持つこと", () => {
			expect(getColumn(refreshTokens, "user_id").notNull).toBe(true);
		});

		it("TC-002: user_id がデフォルト値を持たないこと", () => {
			const userId = getColumn(refreshTokens, "user_id");
			expect(userId.notNull).toBe(true);
			expect(userId.hasDefault).toBe(false);
		});

		it("TC-003: token が NOT NULL 制約を持つこと", () => {
			expect(getColumn(refreshTokens, "token").notNull).toBe(true);
		});

		it("TC-004: token がデフォルト値を持たないこと", () => {
			const token = getColumn(refreshTokens, "token");
			expect(token.notNull).toBe(true);
			expect(token.hasDefault).toBe(false);
		});

		it("TC-005: expires_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(refreshTokens, "expires_at").notNull).toBe(true);
		});

		it("TC-006: expires_at がデフォルト値を持たないこと", () => {
			const expiresAt = getColumn(refreshTokens, "expires_at");
			expect(expiresAt.notNull).toBe(true);
			expect(expiresAt.hasDefault).toBe(false);
		});

		it("TC-007: created_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(refreshTokens, "created_at").notNull).toBe(true);
		});
	});

	describe("一意制約（100〜199）", () => {
		it("TC-101: token が一意制約を持つこと", () => {
			expect(getColumn(refreshTokens, "token").isUnique).toBe(true);
		});
	});

	describe("デフォルト値・自動設定（200〜299）", () => {
		it("TC-201: id が主キーかつ自動採番（UUID）されること", () => {
			const id = getColumn(refreshTokens, "id");
			expect(id.primary).toBe(true);
			expect(id.hasDefault).toBe(true);
		});

		it("TC-202: created_at がデフォルト値（現在時刻）を持つこと", () => {
			expect(getColumn(refreshTokens, "created_at").hasDefault).toBe(true);
		});
	});

	describe("外部キー制約（300〜399）", () => {
		it("TC-301: user_id が users.id を参照し、削除時 cascade であること", () => {
			expect(getForeignKeys(refreshTokens)).toContainEqual({
				columns: ["user_id"],
				foreignColumns: ["id"],
				onDelete: "cascade",
			});
		});
	});

	describe("インデックス（500〜599）", () => {
		it("TC-501: user_id にインデックスが定義されていること", () => {
			expect(getIndexes(refreshTokens)).toContainEqual({
				name: "refresh_tokens_user_id_idx",
				columns: ["user_id"],
				unique: false,
			});
		});
	});
});
