import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { type RefreshToken, refreshTokens } from "../db/schema.js";
import type { Executor } from "./types.js";

/** トークン文字列でリフレッシュトークンを1件取得する */
export const findByToken = async (
	token: string,
	executor: Executor = db,
): Promise<RefreshToken | undefined> => {
	const [record] = await executor
		.select()
		.from(refreshTokens)
		.where(eq(refreshTokens.token, token))
		.limit(1);
	return record;
};

/** リフレッシュトークンを作成する */
export const create = async (
	values: { userId: string; token: string; expiresAt: Date },
	executor: Executor = db,
): Promise<void> => {
	await executor.insert(refreshTokens).values(values);
};

/** ID を指定してリフレッシュトークンを失効させる */
export const revokeById = async (id: string, executor: Executor = db): Promise<void> => {
	await executor
		.update(refreshTokens)
		.set({ revokedAt: new Date() })
		.where(eq(refreshTokens.id, id));
};

/** ユーザーの未失効リフレッシュトークンをすべて失効させる */
export const revokeActiveByUserId = async (
	userId: string,
	executor: Executor = db,
): Promise<void> => {
	await executor
		.update(refreshTokens)
		.set({ revokedAt: new Date() })
		.where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
};

export const refreshTokenRepository = {
	findByToken,
	create,
	revokeById,
	revokeActiveByUserId,
};
