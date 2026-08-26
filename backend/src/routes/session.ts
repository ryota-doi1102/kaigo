import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { getAppLogger } from "../lib/logger.js";
import { requireAuth } from "../middleware/auth.js";
import { sessionService } from "../services/sessionService/index.js";

const logger = getAppLogger(["routes", "session"]);

const errorResponseSchema = z.object({
	status_code: z.number(),
	is_success: z.literal(false),
	error: z.object({ code: z.string(), messages: z.array(z.string()) }),
});

const sessionRoute = new OpenAPIHono();

// GET / のみ認証必須（/redirect は未認証時に遷移させるエンドポイントのため適用しない）
sessionRoute.use("/", requireAuth());

/** GET /api/v1/session — セッション情報取得 */
const getSessionRoute = createRoute({
	method: "get",
	path: "/",
	tags: ["Session"],
	summary: "セッション情報取得",
	responses: {
		200: {
			content: {
				"application/json": {
					schema: z.object({
						status_code: z.number(),
						is_success: z.literal(true),
						data: z.object({
							id: z.string(),
							email: z.string(),
							role: z.enum(["ADMIN", "MEMBER"]),
						}),
					}),
				},
			},
			description: "取得成功",
		},
		401: {
			content: { "application/json": { schema: errorResponseSchema } },
			description: "未認証・トークン無効",
		},
		403: {
			content: { "application/json": { schema: errorResponseSchema } },
			description: "このアプリに対するロールが無い",
		},
		500: {
			content: { "application/json": { schema: errorResponseSchema } },
			description: "サーバーエラー",
		},
	},
});

sessionRoute.openapi(getSessionRoute, (c) => {
	logger.info("セッション情報取得処理開始");
	const data = sessionService.getSession(c.get("authUser"));
	return c.json({ status_code: 200, is_success: true as const, data }, 200);
});

/** GET /api/v1/session/redirect — サインイン画面へのリダイレクト */
const signinRedirectRoute = createRoute({
	method: "get",
	path: "/redirect",
	tags: ["Session"],
	summary: "サインイン画面へのリダイレクト",
	responses: {
		302: {
			headers: z.object({ Location: z.string() }),
			description: "Gatekeeper のサインイン画面へリダイレクト",
		},
		500: {
			content: { "application/json": { schema: errorResponseSchema } },
			description: "サーバーエラー",
		},
	},
});

sessionRoute.openapi(signinRedirectRoute, (c) => {
	logger.info("サインイン画面へのリダイレクト処理開始");
	const destination = sessionService.buildSigninRedirectUrl();
	return c.redirect(destination, 302);
});

export { sessionRoute };
