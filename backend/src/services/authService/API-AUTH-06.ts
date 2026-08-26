import { randomUUID } from "node:crypto";
import { maskEmail } from "@shared/utils/index.js";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { passwordResetTokenRepository, userRepository } from "../../repositories/index.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-06"]);

export const requestPasswordReset = async (email: string): Promise<{ token: string }> => {
	// ユーザー存在確認（退会済みは対象外）
	const user = await userRepository.findActiveByEmail(email);

	if (!user) {
		logger.error("ユーザーが見つかりません", { email: maskEmail(email) });
		throw new AppError(404, "NOT_FOUND", "このメールアドレスのユーザーが見つかりません");
	}

	logger.debug("DB検索成功");

	// 既存の有効なトークンを無効化
	await passwordResetTokenRepository.revokeActiveByEmail(email);

	logger.debug("既存トークン無効化", { email: maskEmail(email) });

	// 新しいトークンを生成（UUID v4）
	const token = randomUUID();
	const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

	const created = await passwordResetTokenRepository.create({ email, token, expiresAt });

	if (!created) {
		logger.error("DB書き込み失敗", {
			message: "パスワードリセットトークンの INSERT 結果が取得できない",
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");
	logger.info("パスワードリセットトークン発行完了", { email: maskEmail(email) });
	return { token: created.token };
};
