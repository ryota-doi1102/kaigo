import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { refreshTokenRepository } from "../../repositories/index.js";
import { getTokenInvalidReason } from "./common.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-05"]);

export const signout = async (token: string): Promise<void> => {
	// トークンを検索
	const tokenRecord = await refreshTokenRepository.findByToken(token);

	// トークンの有効性を確認（存在・未失効・有効期限内）
	const reason = getTokenInvalidReason(tokenRecord);
	if (reason || !tokenRecord) {
		logger.error("リフレッシュトークン検証失敗", { reason: reason ?? "存在しない" });
		throw new AppError(401, "UNAUTHORIZED", "トークンが無効です");
	}

	logger.debug("トークン検証成功");

	// リフレッシュトークンを無効化
	try {
		await refreshTokenRepository.revokeById(tokenRecord.id);
	} catch (error) {
		logger.error("DB書き込み失敗", {
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");
	logger.info("サインアウト完了");
};
