import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	resolve: {
		alias: {
			"@shared": resolve(__dirname, "../shared"),
		},
	},
	test: {
		globals: true,
		environment: "node",
		// リポジトリ層テストは単一のテスト用 DB を共有し beforeEach で truncate するため、
		// ファイル並列実行を無効にしてテスト間の干渉を防ぐ
		fileParallelism: false,
		env: {
			NODE_ENV: "test",
			// 既定は devcontainer 内から見た接続先（.env の DATABASE_URL と同じ流儀）。
			// ホストから実行する場合は TEST_DATABASE_URL で上書きする（docs/rules/test/db.md 参照）
			DATABASE_URL:
				process.env["TEST_DATABASE_URL"] ?? "postgresql://postgres:password@db:5432/app_db_test",
			JWT_SECRET: "test_secret",
			PORT: "3001",
		},
		coverage: {
			provider: "v8",
			reporter: ["text", "lcov", "html"],
			include: ["src/**/*.ts"],
			exclude: ["src/index.ts", "src/db/index.ts"],
		},
	},
});
