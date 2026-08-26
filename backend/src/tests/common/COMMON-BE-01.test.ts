import { maskEmail } from "@shared/utils/index.js";
import { describe, expect, it } from "vitest";

// 対象モジュール: maskEmail（shared/utils/mask.ts）
// 仕様書: docs/tests/common/backend/COMMON-BE-01.md
// 純粋関数のためモックせず直接呼ぶ

describe("COMMON-BE-01 maskEmail", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: ローカル部の先頭1文字だけ残してマスクする", () => {
			expect(maskEmail("test@example.com")).toBe("t***@example.com");
		});

		it("TC-002: ドメインはマスクしない", () => {
			expect(maskEmail("user@sub.example.co.jp")).toBe("u***@sub.example.co.jp");
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: `@` を含まない文字列は全体をマスクする", () => {
			expect(maskEmail("no-at-sign")).toBe("***");
		});

		it("TC-102: 空文字は全体をマスクする", () => {
			expect(maskEmail("")).toBe("***");
		});

		it("TC-103: ローカル部が空（先頭が `@`）の場合は全体をマスクする", () => {
			expect(maskEmail("@example.com")).toBe("***");
		});

		it("TC-104: ドメイン部が空（末尾が `@`）の場合は全体をマスクする", () => {
			expect(maskEmail("user@")).toBe("***");
		});

		it("TC-105: ローカル部が1文字でも先頭1文字を残す", () => {
			expect(maskEmail("a@example.com")).toBe("a***@example.com");
		});

		it("TC-106: `@` が複数ある場合は最初の `@` までをローカル部として扱う", () => {
			expect(maskEmail("a@b@example.com")).toBe("a***@b");
		});
	});
});
