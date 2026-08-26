import { randomUUID } from "node:crypto";
import { maskEmail } from "@shared/utils/index.js";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { signupTokenRepository } from "../../repositories/index.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-01"]);

export const requestSignup = async (email: string): Promise<{ token: string }> => {
	// 既存の有効なトークンを無効化
	await signupTokenRepository.revokeActiveByEmail(email);

	logger.debug("既存トークンを無効化", { email: maskEmail(email) });

	// 新しいトークンを生成（UUID v4）
	const token = randomUUID();
	const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

	const created = await signupTokenRepository.create({ email, token, expiresAt });

	// DBへの挿入に失敗した場合（通常は発生しない）
	if (!created) {
		logger.error("DB書き込み失敗", { message: "サインアップトークンの INSERT 結果が取得できない" });
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("トークン生成・DB保存完了", { email: maskEmail(email) });
	logger.info("サインアップトークン発行完了", { email: maskEmail(email) });
	return { token: created.token };
};
