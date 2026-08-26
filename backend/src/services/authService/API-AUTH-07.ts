import { maskEmail } from "@shared/utils/index.js";
import { hash } from "bcryptjs";
import { db } from "../../db/index.js";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import {
	passwordResetTokenRepository,
	refreshTokenRepository,
	userRepository,
} from "../../repositories/index.js";
import { getTokenInvalidReason } from "./common.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-07"]);

export const resetPassword = async (token: string, password: string): Promise<void> => {
	// トークンを検索
	const tokenRecord = await passwordResetTokenRepository.findByToken(token);

	// トークンの有効性を確認（存在・未失効・未使用・有効期限内）
	const reason = getTokenInvalidReason(tokenRecord);
	if (reason || !tokenRecord) {
		logger.error("トークン検証失敗", { reason: reason ?? "存在しない" });
		throw new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです");
	}

	logger.debug("トークン検証成功");

	// 対象ユーザーを取得（退会済みは対象外）
	const user = await userRepository.findActiveByEmail(tokenRecord.email);

	if (!user) {
		logger.error("ユーザーが見つかりません", { email: maskEmail(tokenRecord.email) });
		throw new AppError(404, "NOT_FOUND", "ユーザーが見つかりません");
	}

	logger.debug("DB検索成功");

	// 新しいパスワードをハッシュ化
	const passwordHash = await hash(password, 12);

	logger.debug("パスワードハッシュ化完了");

	// トランザクション: パスワード更新 + トークン使用済み + リフレッシュトークン全失効
	try {
		await db.transaction(async (tx) => {
			await userRepository.updatePasswordHash(user.id, passwordHash, tx);
			await passwordResetTokenRepository.markUsed(tokenRecord.id, tx);
			// セキュリティのため既存リフレッシュトークンをすべて失効させる
			await refreshTokenRepository.revokeActiveByUserId(user.id, tx);
		});
	} catch (error) {
		logger.error("DB書き込み失敗", {
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");
	logger.info("パスワードリセット完了", { email: maskEmail(tokenRecord.email) });
};
