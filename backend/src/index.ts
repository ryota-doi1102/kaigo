import "dotenv/config";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context, Next } from "hono";
import { getAppLogger, initLogger } from "./lib/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRoute } from "./routes/auth.js";
import health from "./routes/health.js";
import { sessionRoute } from "./routes/session.js";

// ロガーを初期化
await initLogger();

const logger = getAppLogger(["server"]);

// Hono アプリ
const app = new OpenAPIHono();

// リクエスト/レスポンスをログに記録するミドルウェア
app.use(async (c: Context, next: Next) => {
	const start = Date.now();
	await next();
	const ms = Date.now() - start;
	logger.info("HTTPリクエスト処理完了", {
		method: c.req.method,
		path: c.req.path,
		status: c.res.status,
		ms,
	});
});

// 静的ファイル（プロフィール画像）
app.use("/uploads/*", serveStatic({ root: "./" }));

// ルーティング
app.route("/health", health);

// 認証系は本番環境では登録しない（本番の認証は Gatekeeper に委譲するため）
if (process.env.NODE_ENV !== "production") {
	app.route("/api/v1/auth", authRoute);
}

// セッション系は本番環境のみ登録する（ローカル開発は自前の認証機能で認証状態を判定するため）
if (process.env.NODE_ENV === "production") {
	app.route("/api/v1/session", sessionRoute);
}

// OpenAPI スキーマ・Swagger UI（非本番環境のみ）
if (process.env.NODE_ENV !== "production") {
	app.doc("/doc", {
		openapi: "3.0.0",
		info: { title: "API ドキュメント", version: "1.0.0" },
	});
	app.get("/ui", swaggerUI({ url: "/doc" }));
}

// 404
app.notFound(notFoundHandler);

// エラーハンドラー
app.onError(errorHandler);

// サーバー起動
const port = Number(process.env.PORT ?? 3000);
logger.info("サーバー起動", { port });

serve({ fetch: app.fetch, port });

export default app;
