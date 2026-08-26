import { pgEnum, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

// 有効値は shared/constants/roles.ts（UserRole）と一致させる
export const userRole = pgEnum("user_role", ["ADMIN", "MEMBER"]);

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	email: varchar("email", { length: 255 }).notNull().unique(),
	passwordHash: varchar("password_hash", { length: 255 }).notNull(),
	role: userRole("role").default("MEMBER").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.notNull()
		.$onUpdate(() => new Date()),
	deletedAt: timestamp("deleted_at"),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
