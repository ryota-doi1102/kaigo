import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) {
	throw new Error("DATABASE_URL is not set");
}

const client = postgres(databaseUrl, {
	ssl: process.env["NODE_ENV"] === "production" ? "require" : false,
});

export const db = drizzle(client, { schema });
