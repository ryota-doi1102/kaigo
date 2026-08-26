import type { UserRoleType } from "@shared/constants/index.js";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { type User, users } from "../db/schema.js";
import type { Executor } from "./types.js";

/** メールアドレスで有効なユーザー（退会済みを除く）を1件取得する */
export const findActiveByEmail = async (
	email: string,
	executor: Executor = db,
): Promise<User | undefined> => {
	const [user] = await executor
		.select()
		.from(users)
		.where(and(eq(users.email, email), isNull(users.deletedAt)))
		.limit(1);
	return user;
};

/** メールアドレスでユーザーを1件取得する（退会済みも含む。重複チェック用） */
export const findByEmail = async (
	email: string,
	executor: Executor = db,
): Promise<User | undefined> => {
	const [user] = await executor.select().from(users).where(eq(users.email, email)).limit(1);
	return user;
};

/** ID でユーザーを1件取得する */
export const findById = async (id: string, executor: Executor = db): Promise<User | undefined> => {
	const [user] = await executor.select().from(users).where(eq(users.id, id)).limit(1);
	return user;
};

/** ユーザーを作成し、作成したレコードを返す */
export const create = async (
	values: { email: string; passwordHash: string; role: UserRoleType },
	executor: Executor = db,
): Promise<User | undefined> => {
	const [created] = await executor.insert(users).values(values).returning();
	return created;
};

/** パスワードハッシュを更新する */
export const updatePasswordHash = async (
	id: string,
	passwordHash: string,
	executor: Executor = db,
): Promise<void> => {
	// updatedAt はスキーマの $onUpdate（DB-AUTH-01）で自動設定されるため指定しない
	await executor.update(users).set({ passwordHash }).where(eq(users.id, id));
};

export const userRepository = {
	findActiveByEmail,
	findByEmail,
	findById,
	create,
	updatePasswordHash,
};
