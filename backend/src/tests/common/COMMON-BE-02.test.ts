import { describe, expect, it } from "vitest";
import { getAppLogger, initLogger } from "../../lib/logger.js";

// 対象モジュール: getAppLogger / initLogger（backend/src/lib/logger.ts）
// 仕様書: docs/tests/common/backend/COMMON-BE-02.md
//
// 他分類のテストは 18 ファイルでロガーをモックしているため、実物の挙動を担保するのはこのファイルだけ。
// 規約どおり **ロガーはモックしない**（docs/rules/test/common.md「注意事項」）。

/** LogTape のロガーからカテゴリを取り出す */
const categoryOf = (logger: ReturnType<typeof getAppLogger>): readonly string[] =>
	(logger as unknown as { category: readonly string[] }).category;

describe("COMMON-BE-02 backend ロガー", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: getAppLogger はカテゴリの先頭に app を付与する", () => {
			const logger = getAppLogger(["services", "auth"]);

			expect(categoryOf(logger)).toEqual(["app", "services", "auth"]);
		});

		it("TC-002: 渡したカテゴリの順序を保って連結する", () => {
			const logger = getAppLogger(["services", "auth", "API-AUTH-03"]);

			expect(categoryOf(logger)).toEqual(["app", "services", "auth", "API-AUTH-03"]);
		});

		it("TC-003: 取得したロガーが各レベルのメソッドを持つ", () => {
			const logger = getAppLogger(["middleware", "error"]);

			for (const level of ["debug", "info", "warn", "error"] as const) {
				expect(typeof logger[level]).toBe("function");
			}
		});

		// LogTape の configure() は二重呼び出しで失敗するため、initLogger を呼ぶ TC はこの1件のみ
		it("TC-004: initLogger はロガー設定を完了する", async () => {
			await expect(initLogger()).resolves.toBeUndefined();
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: 空配列を渡すとカテゴリは app のみになる", () => {
			const logger = getAppLogger([]);

			expect(categoryOf(logger)).toEqual(["app"]);
		});

		it("TC-102: 同じカテゴリで呼ぶと同一のロガーを返す", () => {
			const first = getAppLogger(["lib", "same"]);
			const second = getAppLogger(["lib", "same"]);

			expect(first).toBe(second);
		});

		it("TC-103: 異なるカテゴリでは別のロガーを返す", () => {
			const a = getAppLogger(["lib", "a"]);
			const b = getAppLogger(["lib", "b"]);

			expect(a).not.toBe(b);
		});

		it("TC-104: 未設定のカテゴリでもログ出力が例外にならない", () => {
			const logger = getAppLogger(["unknown", "category"]);

			expect(() => logger.info("テストメッセージ", { key: "value" })).not.toThrow();
		});
	});
});
