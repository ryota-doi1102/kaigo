import { defineConfig, devices } from "@playwright/test";

// E2E の接続先。既定はローカル開発の frontend（5173）
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:5173";

export default defineConfig({
	testDir: "./e2e/specs",
	fullyParallel: true,
	forbidOnly: !!process.env["CI"],
	retries: process.env["CI"] ? 2 : 0,
	workers: process.env["CI"] ? 1 : undefined,
	reporter: "html",
	use: {
		baseURL,
		trace: "on-first-retry",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: {
		command: "npm run dev:frontend",
		url: baseURL,
		reuseExistingServer: !process.env["CI"],
	},
});
