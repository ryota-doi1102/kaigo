import { describe, expect, it } from "vitest";
import { passwordResetTokens } from "../../../db/schema.js";
import { getColumn, getIndexes } from "./_schemaHelpers.js";

// 対象テーブル: password_reset_tokens（backend/src/db/schema/DB-AUTH-04.ts）
// 仕様書: docs/tests/db/schema/AUTH/DB-AUTH-04.md
describe("DB-AUTH-04 password_reset_tokens スキーマ制約", () => {
	describe("NOT NULL 制約（001〜099）", () => {
		it("TC-001: email が NOT NULL 制約を持つこと", () => {
			expect(getColumn(passwordResetTokens, "email").notNull).toBe(true);
		});

		it("TC-002: email がデフォルト値を持たないこと", () => {
			const email = getColumn(passwordResetTokens, "email");
			expect(email.notNull).toBe(true);
			expect(email.hasDefault).toBe(false);
		});

		it("TC-003: token が NOT NULL 制約を持つこと", () => {
			expect(getColumn(passwordResetTokens, "token").notNull).toBe(true);
		});

		it("TC-004: token がデフォルト値を持たないこと", () => {
			const token = getColumn(passwordResetTokens, "token");
			expect(token.notNull).toBe(true);
			expect(token.hasDefault).toBe(false);
		});

		it("TC-005: expires_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(passwordResetTokens, "expires_at").notNull).toBe(true);
		});

		it("TC-006: expires_at がデフォルト値を持たないこと", () => {
			const expiresAt = getColumn(passwordResetTokens, "expires_at");
			expect(expiresAt.notNull).toBe(true);
			expect(expiresAt.hasDefault).toBe(false);
		});

		it("TC-007: created_at が NOT NULL 制約を持つこと", () => {
			expect(getColumn(passwordResetTokens, "created_at").notNull).toBe(true);
		});
	});

	describe("一意制約（100〜199）", () => {
		it("TC-101: token が一意制約を持つこと", () => {
			expect(getColumn(passwordResetTokens, "token").isUnique).toBe(true);
		});
	});

	describe("デフォルト値・自動設定（200〜299）", () => {
		it("TC-201: id が主キーかつ自動採番（UUID）されること", () => {
			const id = getColumn(passwordResetTokens, "id");
			expect(id.primary).toBe(true);
			expect(id.hasDefault).toBe(true);
		});

		it("TC-202: created_at がデフォルト値（現在時刻）を持つこと", () => {
			expect(getColumn(passwordResetTokens, "created_at").hasDefault).toBe(true);
		});
	});

	describe("インデックス（500〜599）", () => {
		it("TC-501: email にインデックスが定義されていること", () => {
			expect(getIndexes(passwordResetTokens)).toContainEqual({
				name: "password_reset_tokens_email_idx",
				columns: ["email"],
				unique: false,
			});
		});
	});
});
