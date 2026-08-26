import { beforeEach, describe, expect, it } from "vitest";
import {
	clearTokens,
	getAccessToken,
	getRefreshToken,
	isAuthenticated,
	setTokens,
} from "@/lib/auth";

// 対象モジュール: トークン管理（frontend/src/lib/auth.ts）
// 仕様書: docs/tests/common/frontend/COMMON-FE-02.md
//
// 画面テストは 4 ファイルでこのモジュールをモックするため、実挙動を担保するのはこのファイルだけ。
// localStorage は jsdom の実物を使う（モックしない）。

/** ログイン・ログアウト時に破棄されるセッション固有のキー */
const SESSION_KEY = "userListSearchState";

beforeEach(() => {
	localStorage.clear();
});

describe("COMMON-FE-02 トークン管理", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: setTokens はアクセストークンとリフレッシュトークンを保存する", () => {
			setTokens("access-1", "refresh-1");

			expect(localStorage.getItem("accessToken")).toBe("access-1");
			expect(localStorage.getItem("refreshToken")).toBe("refresh-1");
		});

		it("TC-002: getAccessToken は保存済みのアクセストークンを返す", () => {
			setTokens("access-1", "refresh-1");

			expect(getAccessToken()).toBe("access-1");
		});

		it("TC-003: getRefreshToken は保存済みのリフレッシュトークンを返す", () => {
			setTokens("access-1", "refresh-1");

			expect(getRefreshToken()).toBe("refresh-1");
		});

		it("TC-004: clearTokens は両方のトークンを削除する", () => {
			setTokens("access-1", "refresh-1");

			clearTokens();

			expect(getAccessToken()).toBeNull();
			expect(getRefreshToken()).toBeNull();
		});

		it("TC-005: isAuthenticated はトークンがあるとき true を返す", () => {
			setTokens("access-1", "refresh-1");

			expect(isAuthenticated()).toBe(true);
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: 未保存のとき getAccessToken は null を返す", () => {
			expect(getAccessToken()).toBeNull();
		});

		it("TC-102: 未保存のとき getRefreshToken は null を返す", () => {
			expect(getRefreshToken()).toBeNull();
		});

		it("TC-103: 未保存のとき isAuthenticated は false を返す", () => {
			expect(isAuthenticated()).toBe(false);
		});

		it("TC-104: clearTokens 後は isAuthenticated が false になる", () => {
			setTokens("access-1", "refresh-1");

			clearTokens();

			expect(isAuthenticated()).toBe(false);
		});

		it("TC-105: setTokens は既存のトークンを上書きする", () => {
			setTokens("old-access", "old-refresh");

			setTokens("new-access", "new-refresh");

			expect(getAccessToken()).toBe("new-access");
			expect(getRefreshToken()).toBe("new-refresh");
		});

		it("TC-106: setTokens はセッション固有のキーを破棄する", () => {
			localStorage.setItem(SESSION_KEY, "前のユーザーの検索条件");

			setTokens("access-1", "refresh-1");

			expect(localStorage.getItem(SESSION_KEY)).toBeNull();
		});

		it("TC-107: clearTokens もセッション固有のキーを破棄する", () => {
			setTokens("access-1", "refresh-1");
			localStorage.setItem(SESSION_KEY, "検索条件");

			clearTokens();

			expect(localStorage.getItem(SESSION_KEY)).toBeNull();
		});

		it("TC-108: clearTokens は未保存の状態でも例外にならない", () => {
			expect(() => clearTokens()).not.toThrow();
		});

		it("TC-109: 空文字のトークンでも isAuthenticated は true になる（存在判定のため）", () => {
			setTokens("", "");

			expect(isAuthenticated()).toBe(true);
		});

		it("TC-110: セッション固有以外のキーは削除しない", () => {
			localStorage.setItem("theme", "dark");
			setTokens("access-1", "refresh-1");

			clearTokens();

			expect(localStorage.getItem("theme")).toBe("dark");
		});
	});
});
