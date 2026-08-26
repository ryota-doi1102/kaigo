import type { RouteObject } from "react-router-dom";
import { AppLayout } from "@/components/common/AppLayout";
import { RequireAuth } from "@/components/common/RequireAuth";
import { ResetPasswordPage } from "@/pages/auth/ResetPassword";
import { SignInPage } from "@/pages/auth/SignIn";
import { SignUpPage } from "@/pages/auth/SignUp";
import { HomePage } from "@/pages/home/HomePage";

// 認証画面（レイアウトなし・認証不要）
// 本番環境ではビルドに含めない（本番の認証は Gatekeeper に委譲し、/api/v1/auth/* も登録されないため）
const authRoutes: RouteObject[] = import.meta.env.PROD
	? []
	: [
			{
				path: "/sign-in",
				element: <SignInPage />,
			},
			{
				path: "/sign-up",
				element: <SignUpPage />,
			},
			{
				path: "/reset-password",
				element: <ResetPasswordPage />,
			},
		];

export const routes: RouteObject[] = [
	...authRoutes,
	// アプリ画面（認証必須・共通レイアウトあり）
	{
		element: <RequireAuth />,
		children: [
			{
				element: <AppLayout />,
				children: [
					{
						path: "/",
						element: <HomePage />,
					},
				],
			},
		],
	},
];
