import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { refreshTokenRepository, userRepository } from "../../repositories/index.js";
import { createAccessToken, createRefreshToken, getTokenInvalidReason } from "./common.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-04"]);

export const refresh = async (
	token: string,
): Promise<{ accessToken: string; refreshToken: string }> => {
	const unauthorizedError = new AppError(
		401,
		"UNAUTHORIZED",
		"リフレッシュトークンが無効または期限切れです",
	);

	// トークンを検索
	const tokenRecord = await refreshTokenRepository.findByToken(token);

	// トークンの有効性を確認（存在・未失効・有効期限内）
	const reason = getTokenInvalidReason(tokenRecord);
	if (reason || !tokenRecord) {
		logger.error("リフレッシュトークン検証失敗", { reason: reason ?? "存在しない" });
		throw unauthorizedError;
	}

	// ユーザー情報を取得
	const user = await userRepository.findById(tokenRecord.userId);

	// トークンに紐づくユーザーが存在しない場合
	if (!user) {
		logger.error("リフレッシュトークン検証失敗", { reason: "対応するユーザーが存在しない" });
		throw unauthorizedError;
	}

	logger.debug("トークン検証成功");

	// 古いリフレッシュトークンを無効化（ローテーション）して新しいトークンを発行する
	let accessToken: string;
	let newRefreshToken: string;
	try {
		await refreshTokenRepository.revokeById(tokenRecord.id);

		accessToken = await createAccessToken(user.id, user.email, user.role);
		newRefreshToken = await createRefreshToken(user.id);
	} catch (error) {
		if (error instanceof AppError) throw error;
		logger.error("DB書き込み失敗", {
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");
	logger.info("トークンリフレッシュ完了");
	return { accessToken, refreshToken: newRefreshToken };
};
