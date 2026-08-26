import { z } from "@hono/zod-openapi";
import type { UserRole } from "@shared/constants/index.js";
import type { Context, Next } from "hono";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import { getAppLogger } from "../lib/logger.js";
import { AppError } from "./error.js";

const logger = getAppLogger(["middleware", "auth"]);

export interface JwtPayload {
	sub: string;
	email: string;
	role: UserRole;
	iat: number;
	exp: number;
}

/** 検証済みの認証コンテキスト（環境による検証方式の差はここで吸収する） */
export interface AuthUser {
	userId: string;
	email: string;
	role: UserRole;
}

declare module "hono" {
	interface ContextVariableMap {
		authUser: AuthUser;
	}
}

// Gatekeeper Introspection API のレスポンス（このアプリが使用する項目のみ検証する）
const introspectionResponseSchema = z.object({
	data: z.object({
		userId: z.string(),
		email: z.string(),
		roles: z.array(
			z.object({
				appId: z.string(),
				roleId: z.string(),
				roleType: z.enum(["ADMIN", "MEMBER"]),
			}),
		),
	}),
});

// 本番環境: Gatekeeper の Introspection API に問い合わせてトークンを検証する
const verifyViaGatekeeper = async (c: Context): Promise<AuthUser> => {
	const baseUrl = process.env.GATEKEEPER_BASE_URL;
	const clientAppId = process.env.GATEKEEPER_CLIENT_APP_ID;
	if (!baseUrl || !clientAppId) {
		logger.error("GATEKEEPER_BASE_URL または GATEKEEPER_CLIENT_APP_ID が未設定");
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "Gatekeeper connection is not configured");
	}

	// Cookie が存在しない場合は認証未実施として扱う
	const accessToken = getCookie(c, "access_token");
	if (!accessToken) {
		throw new AppError(401, "UNAUTHORIZED", "認証が必要です");
	}

	// Gatekeeper へのサーバー間通信（ブラウザを経由しないため CORS の制約を受けない）
	logger.debug("Gatekeeper Introspection API を送信", { path: c.req.path });
	const startedAt = Date.now();
	let response: Response;
	try {
		response = await fetch(`${baseUrl}/api/v1/auth/introspect`, {
			method: "POST",
			headers: { Authorization: `Bearer ${accessToken}` },
		});
	} catch (error) {
		logger.error("Gatekeeper Introspection API 呼び出し失敗", {
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
			ms: Date.now() - startedAt,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}
	logger.debug("Gatekeeper Introspection API 応答", {
		status: response.status,
		ms: Date.now() - startedAt,
	});

	// 401 のみ認証エラー。それ以外の非200（5xx・429等）は Gatekeeper 側の障害として 500 で扱う
	if (response.status === 401) {
		logger.warn("Gatekeeper Introspection: トークン無効", { path: c.req.path });
		throw new AppError(401, "UNAUTHORIZED", "トークンが無効です");
	}
	if (!response.ok) {
		logger.error("Gatekeeper Introspection: 予期しないステータス", {
			status: response.status,
			path: c.req.path,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	const parsed = introspectionResponseSchema.safeParse(await response.json());
	if (!parsed.success) {
		logger.error("Gatekeeper Introspection: レスポンス形式が不正", {
			error: parsed.error.message,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	// 自アプリ（GATEKEEPER_CLIENT_APP_ID）に対応するロールのみを見る
	const { userId, email, roles } = parsed.data.data;
	const appRoles = roles.filter((role) => role.appId === clientAppId);
	if (appRoles.length === 0) {
		logger.warn("このアプリに対するロールが見つからない", { userId });
		throw new AppError(403, "FORBIDDEN", "この操作を行う権限がありません");
	}

	// 複数のロールを持つ場合は ADMIN を優先する
	const role: UserRole = appRoles.some((r) => r.roleType === "ADMIN") ? "ADMIN" : "MEMBER";

	return { userId, email, role };
};

// 開発・テスト環境: Authorization: Bearer ヘッダーの JWT を自前で検証する
const verifyViaLocalJwt = async (c: Context): Promise<AuthUser> => {
	// JWT_SECRET が未設定の場合はサーバー設定エラー
	const secret = process.env.JWT_SECRET;
	if (!secret) {
		logger.error("JWT_SECRET が未設定");
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "JWT_SECRET is not set");
	}

	// Authorization ヘッダーが存在しない場合は認証未実施として扱う
	const authorization = c.req.header("Authorization");
	if (!authorization) {
		throw new AppError(401, "UNAUTHORIZED", "認証が必要です");
	}

	const token = authorization.replace(/^Bearer\s+/i, "");

	try {
		const payload = (await verify(token, secret, "HS256")) as unknown as JwtPayload;
		return { userId: payload.sub, email: payload.email, role: payload.role };
	} catch (error) {
		// JWT の検証に失敗した場合（署名不正・期限切れ等）
		logger.warn("JWT 認証失敗", {
			path: c.req.path,
			message: error instanceof Error ? error.message : String(error),
		});
		throw new AppError(401, "UNAUTHORIZED", "トークンが無効です");
	}
};

// トークンを検証し、認証コンテキスト（authUser）をセットするミドルウェアを返す
export const requireAuth = () => {
	return async (c: Context, next: Next): Promise<void> => {
		// 環境による検証方式の分岐はこのミドルウェア内に閉じ込める
		const authUser =
			process.env.NODE_ENV === "production"
				? await verifyViaGatekeeper(c)
				: await verifyViaLocalJwt(c);

		c.set("authUser", authUser);
		await next();
	};
};

// ADMIN ロールを必須とするミドルウェアを返す（requireAuth の後段に適用する）
export const requireAdmin = () => {
	return async (c: Context, next: Next): Promise<void> => {
		if (c.get("authUser")?.role !== "ADMIN") {
			throw new AppError(403, "FORBIDDEN", "この操作を行う権限がありません");
		}
		await next();
	};
};
