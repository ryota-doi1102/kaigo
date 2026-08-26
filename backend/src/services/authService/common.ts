import { randomUUID } from "node:crypto";
import type { UserRole } from "@shared/constants/index.js";
import { sign } from "hono/jwt";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { refreshTokenRepository } from "../../repositories/index.js";

const logger = getAppLogger(["services", "auth", "common"]);

/** トークンが無効な理由を返す（有効なら null）。ログの reason フィールドに使う */
export const getTokenInvalidReason = (
	record: { revokedAt: Date | null; usedAt?: Date | null; expiresAt: Date } | undefined,
): string | null => {
	if (!record) return "存在しない";
	if (record.revokedAt !== null) return "失効済み";
	if (record.usedAt != null) return "使用済み";
	if (record.expiresAt < new Date()) return "期限切れ";
	return null;
};

export const createAccessToken = async (
	userId: string,
	email: string,
	role: UserRole,
): Promise<string> => {
	const jwtSecret = process.env.JWT_SECRET;
	if (!jwtSecret) {
		logger.error("JWT_SECRET が未設定");
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}
	const expiresIn = Number(process.env.JWT_ACCESS_EXPIRES_IN ?? 2400);
	const now = Math.floor(Date.now() / 1000);
	// ローカル開発の認証コンテキスト（AuthUser）を本番と揃えるため role も埋め込む
	return sign({ sub: userId, email, role, iat: now, exp: now + expiresIn }, jwtSecret, "HS256");
};

export const createRefreshToken = async (userId: string): Promise<string> => {
	const refreshExpiresIn = Number(process.env.JWT_REFRESH_EXPIRES_IN ?? 86400);
	const now = Math.floor(Date.now() / 1000);
	const token = randomUUID();
	const expiresAt = new Date((now + refreshExpiresIn) * 1000);
	await refreshTokenRepository.create({ userId, token, expiresAt });
	return token;
};
