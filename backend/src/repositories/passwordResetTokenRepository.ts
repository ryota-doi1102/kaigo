import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { type PasswordResetToken, passwordResetTokens } from "../db/schema.js";
import type { Executor } from "./types.js";

/** トークン文字列でパスワードリセットトークンを1件取得する */
export const findByToken = async (
	token: string,
	executor: Executor = db,
): Promise<PasswordResetToken | undefined> => {
	const [record] = await executor
		.select()
		.from(passwordResetTokens)
		.where(eq(passwordResetTokens.token, token))
		.limit(1);
	return record;
};

/** 同一メールアドレスの未失効トークンをすべて失効させる */
export const revokeActiveByEmail = async (
	email: string,
	executor: Executor = db,
): Promise<void> => {
	await executor
		.update(passwordResetTokens)
		.set({ revokedAt: new Date() })
		.where(and(eq(passwordResetTokens.email, email), isNull(passwordResetTokens.revokedAt)));
};

/** パスワードリセットトークンを作成し、作成したレコードを返す */
export const create = async (
	values: { email: string; token: string; expiresAt: Date },
	executor: Executor = db,
): Promise<PasswordResetToken | undefined> => {
	const [created] = await executor.insert(passwordResetTokens).values(values).returning();
	return created;
};

/** トークンを使用済みにする */
export const markUsed = async (id: string, executor: Executor = db): Promise<void> => {
	await executor
		.update(passwordResetTokens)
		.set({ usedAt: new Date() })
		.where(eq(passwordResetTokens.id, id));
};

export const passwordResetTokenRepository = {
	findByToken,
	revokeActiveByEmail,
	create,
	markUsed,
};
