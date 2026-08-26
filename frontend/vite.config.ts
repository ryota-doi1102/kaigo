import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// backend の接続先。既定はローカル開発の localhost:3000
const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:3000";

// https://vite.dev/config/
export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
			"@shared": path.resolve(__dirname, "../shared"),
		},
	},
	server: {
		host: true,
		// 既定は 5173 / backend は localhost:3000。
		// ポートが埋まっている環境や E2E の並列実行時は環境変数で上書きする
		port: Number(process.env.FRONTEND_PORT ?? 5173),
		strictPort: true,
		proxy: {
			"/api": backendOrigin,
			"/uploads": backendOrigin,
		},
	},
});
