import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { type SignupToken, signupTokens } from "../db/schema.js";
import type { Executor } from "./types.js";

/** トークン文字列でサインアップトークンを1件取得する */
export const findByToken = async (
	token: string,
	executor: Executor = db,
): Promise<SignupToken | undefined> => {
	const [record] = await executor
		.select()
		.from(signupTokens)
		.where(eq(signupTokens.token, token))
		.limit(1);
	return record;
};

/** 同一メールアドレスの未失効トークンをすべて失効させる */
export const revokeActiveByEmail = async (
	email: string,
	executor: Executor = db,
): Promise<void> => {
	await executor
		.update(signupTokens)
		.set({ revokedAt: new Date() })
		.where(and(eq(signupTokens.email, email), isNull(signupTokens.revokedAt)));
};

/** サインアップトークンを作成し、作成したレコードを返す */
export const create = async (
	values: { email: string; token: string; expiresAt: Date },
	executor: Executor = db,
): Promise<SignupToken | undefined> => {
	const [created] = await executor.insert(signupTokens).values(values).returning();
	return created;
};

/** トークンを使用済みにする */
export const markUsed = async (id: string, executor: Executor = db): Promise<void> => {
	await executor.update(signupTokens).set({ usedAt: new Date() }).where(eq(signupTokens.id, id));
};

export const signupTokenRepository = {
	findByToken,
	revokeActiveByEmail,
	create,
	markUsed,
};
