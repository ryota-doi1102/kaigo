import { maskEmail } from "@shared/utils/index.js";
import { compare } from "bcryptjs";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { userRepository } from "../../repositories/index.js";
import { createAccessToken, createRefreshToken } from "./common.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-03"]);

export const signin = async (
	email: string,
	password: string,
): Promise<{ accessToken: string; refreshToken: string }> => {
	const unauthorizedError = new AppError(
		401,
		"UNAUTHORIZED",
		"メールアドレスまたはパスワードが正しくありません",
	);

	// ユーザーを検索（退会済みは除く）
	const user = await userRepository.findActiveByEmail(email);

	// ユーザーが存在しない場合（情報秘匿のため詳細は返さない）
	if (!user) {
		logger.error("認証失敗", { email: maskEmail(email) });
		throw unauthorizedError;
	}

	// パスワード照合
	const isValid = await compare(password, user.passwordHash);
	if (!isValid) {
		logger.error("認証失敗", { email: maskEmail(email) });
		throw unauthorizedError;
	}

	logger.debug("ユーザー認証成功");

	// JWT 発行と refresh_tokens への保存
	let accessToken: string;
	let refreshToken: string;
	try {
		accessToken = await createAccessToken(user.id, user.email, user.role);
		refreshToken = await createRefreshToken(user.id);
	} catch (error) {
		if (error instanceof AppError) throw error;
		logger.error("DB書き込み失敗", {
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
		});
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");
	logger.info("サインイン完了", { userId: user.id });
	return { accessToken, refreshToken };
};
