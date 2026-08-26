import { describe, expect, it } from "vitest";
import { getAppLogger, initLogger } from "@/lib/logger";

// 対象モジュール: getAppLogger / initLogger（frontend/src/lib/logger.ts）
// 仕様書: docs/tests/common/frontend/COMMON-FE-03.md
//
// 規約どおり **ロガーはモックしない**（docs/rules/test/common.md「注意事項」）。
// 本番/開発の出し分けは import.meta.env.PROD に依存するため検証対象にしない。

/** LogTape のロガーからカテゴリを取り出す */
const categoryOf = (logger: ReturnType<typeof getAppLogger>): readonly string[] =>
	(logger as unknown as { category: readonly string[] }).category;

describe("COMMON-FE-03 frontend ロガー", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: getAppLogger はカテゴリの先頭に app を付与する", () => {
			const logger = getAppLogger(["screens", "SCR-AUTH-01"]);

			expect(categoryOf(logger)).toEqual(["app", "screens", "SCR-AUTH-01"]);
		});

		it("TC-002: 渡したカテゴリの順序を保って連結する", () => {
			const logger = getAppLogger(["a", "b", "c"]);

			expect(categoryOf(logger)).toEqual(["app", "a", "b", "c"]);
		});

		it("TC-003: 取得したロガーが各レベルのメソッドを持つ", () => {
			const logger = getAppLogger(["lib", "api"]);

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
			const first = getAppLogger(["screens", "same"]);
			const second = getAppLogger(["screens", "same"]);

			expect(first).toBe(second);
		});

		it("TC-103: 未設定のカテゴリでもログ出力が例外にならない", () => {
			const logger = getAppLogger(["unknown"]);

			expect(() => logger.info("テストメッセージ", { key: "value" })).not.toThrow();
		});
	});
});
