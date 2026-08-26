import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const runMigrate = async () => {
	const databaseUrl = process.env["DATABASE_URL"];
	if (!databaseUrl) {
		throw new Error("DATABASE_URL is not set");
	}

	const migrationClient = postgres(databaseUrl, {
		max: 1,
		ssl: process.env["NODE_ENV"] === "production" ? "require" : false,
	});
	const db = drizzle(migrationClient);

	await migrate(db, { migrationsFolder: "./drizzle" });

	await migrationClient.end();
};

runMigrate()
	.then(() => {
		console.log("Migration completed");
		process.exit(0);
	})
	.catch((error) => {
		console.error("Migration failed", error);
		process.exit(1);
	});
