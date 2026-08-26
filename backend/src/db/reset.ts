import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// ローカル DB のリセット専用スクリプト（全スキーマ破棄 → マイグレーション再適用）。
// マイグレーション管理テーブル（drizzle スキーマ）も破棄するため、まっさらな状態から適用される。
// 誤って本番・リモート DB を破棄しないよう、接続先はローカルホストのみ許可する。
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1", "db"];

const runReset = async () => {
	const databaseUrl = process.env["DATABASE_URL"];
	if (!databaseUrl) {
		throw new Error("DATABASE_URL is not set");
	}

	const host = new URL(databaseUrl).hostname;
	if (!LOCAL_HOSTS.includes(host)) {
		throw new Error(
			`db:reset はローカル DB のみ対象です（接続先ホスト: ${host}）。DATABASE_URL を確認してください。`,
		);
	}

	const client = postgres(databaseUrl, { max: 1, ssl: false });

	// public スキーマと drizzle（マイグレーション管理）スキーマを破棄して作り直す
	await client.unsafe("DROP SCHEMA IF EXISTS public CASCADE");
	await client.unsafe("DROP SCHEMA IF EXISTS drizzle CASCADE");
	await client.unsafe("CREATE SCHEMA public");

	// 統合済みマイグレーションを適用
	const db = drizzle(client);
	await migrate(db, { migrationsFolder: "./drizzle" });

	await client.end();
};

runReset()
	.then(() => {
		console.log("Database reset completed");
		process.exit(0);
	})
	.catch((error) => {
		console.error("Database reset failed", error);
		process.exit(1);
	});
