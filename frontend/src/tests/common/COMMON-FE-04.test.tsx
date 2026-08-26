import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequireAuth } from "@/components/common/RequireAuth";
import * as authLib from "@/lib/auth";

// 対象モジュール: RequireAuth（frontend/src/components/common/RequireAuth.tsx）
// 仕様書: docs/tests/common/frontend/COMMON-FE-04.md
//
// 規約どおり MemoryRouter で包み、認証状態の取得元（@/lib/auth）のみをモックする。

vi.mock("@/lib/auth");

/** 保護ルートと遷移先を持つルーティングを組み立てる */
const renderWithRoutes = (initialPath: string) =>
	render(
		<MemoryRouter initialEntries={[initialPath]}>
			<Routes>
				<Route element={<RequireAuth />}>
					<Route path="/" element={<div>保護されたコンテンツ</div>} />
					<Route path="/settings" element={<div>設定画面</div>} />
				</Route>
				<Route path="/sign-in" element={<div>サインイン画面</div>} />
			</Routes>
		</MemoryRouter>,
	);

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(authLib.isAuthenticated).mockReturnValue(false);
});

describe("COMMON-FE-04 RequireAuth", () => {
	describe("正常系（001〜099）", () => {
		it("TC-001: 認証済みのとき子ルートを描画する", () => {
			vi.mocked(authLib.isAuthenticated).mockReturnValue(true);

			renderWithRoutes("/");

			expect(screen.getByText("保護されたコンテンツ")).toBeInTheDocument();
		});

		it("TC-002: 認証済みのときサインイン画面は描画しない", () => {
			vi.mocked(authLib.isAuthenticated).mockReturnValue(true);

			renderWithRoutes("/");

			expect(screen.queryByText("サインイン画面")).not.toBeInTheDocument();
		});
	});

	describe("分岐・境界値（100〜299）", () => {
		it("TC-101: 未認証のときサインイン画面へリダイレクトする", () => {
			renderWithRoutes("/");

			expect(screen.getByText("サインイン画面")).toBeInTheDocument();
		});

		it("TC-102: 未認証のとき保護されたコンテンツを描画しない", () => {
			renderWithRoutes("/");

			expect(screen.queryByText("保護されたコンテンツ")).not.toBeInTheDocument();
		});

		it("TC-103: 保護ルートが複数あっても未認証ならリダイレクトする", () => {
			renderWithRoutes("/settings");

			expect(screen.getByText("サインイン画面")).toBeInTheDocument();
			expect(screen.queryByText("設定画面")).not.toBeInTheDocument();
		});

		it("TC-104: 認証済みなら別の保護ルートも描画する", () => {
			vi.mocked(authLib.isAuthenticated).mockReturnValue(true);

			renderWithRoutes("/settings");

			expect(screen.getByText("設定画面")).toBeInTheDocument();
		});

		it("TC-105: 認証状態の判定に isAuthenticated を使う", () => {
			renderWithRoutes("/");

			expect(authLib.isAuthenticated).toHaveBeenCalled();
		});
	});
});
