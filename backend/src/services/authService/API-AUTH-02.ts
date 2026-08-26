import type { UserRoleType } from "@shared/constants/index.js";
import { maskEmail } from "@shared/utils/index.js";
import { hash } from "bcryptjs";
import { db } from "../../db/index.js";
import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";
import { signupTokenRepository, userRepository } from "../../repositories/index.js";
import { createAccessToken, getTokenInvalidReason } from "./common.js";

const logger = getAppLogger(["services", "auth", "API-AUTH-02"]);

export const signup = async (
	token: string,
	email: string,
	password: string,
	role: UserRoleType,
): Promise<{ accessToken: string }> => {
	// トークンを検索
	const tokenRecord = await signupTokenRepository.findByToken(token);

	// トークンの有効性を確認（存在・未失効・未使用・有効期限内・メールアドレス一致）
	const reason =
		getTokenInvalidReason(tokenRecord) ??
		(tokenRecord && tokenRecord.email !== email ? "メールアドレス不一致" : null);

	if (reason || !tokenRecord) {
		logger.error("トークン検証失敗", { reason: reason ?? "存在しない" });
		throw new AppError(401, "UNAUTHORIZED", "トークンが無効または期限切れです");
	}

	logger.debug("トークン検証成功");

	// メールアドレスの重複確認
	const existing = await userRepository.findByEmail(email);

	if (existing) {
		logger.error("メールアドレス重複", { email: maskEmail(email) });
		throw new AppError(409, "CONFLICT", "このメールアドレスは既に登録済みです");
	}

	logger.debug("重複チェック成功");

	// パスワードをハッシュ化
	const passwordHash = await hash(password, 12);

	logger.debug("パスワードハッシュ化完了");

	// トランザクション: ユーザー作成 + トークン使用済み更新
	const created = await db.transaction(async (tx) => {
		const newUser = await userRepository.create({ email, passwordHash, role }, tx);

		// ユーザー挿入に失敗した場合（通常は発生しない）
		if (!newUser) {
			logger.error("DB書き込み失敗", {
				message: "ユーザーの INSERT 結果が取得できない（トランザクション内）",
			});
			throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
		}

		await signupTokenRepository.markUsed(tokenRecord.id, tx);

		return newUser;
	});

	// トランザクション結果が取得できない場合（通常は発生しない）
	if (!created) {
		logger.error("DB書き込み失敗", { message: "サインアップトランザクション結果が取得できない" });
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "予期せぬエラーが発生しました");
	}

	logger.debug("DB書き込み成功");

	const accessToken = await createAccessToken(created.id, created.email, created.role);

	logger.debug("JWT発行完了");
	logger.info("サインアップ完了", { userId: created.id });
	return { accessToken };
};
