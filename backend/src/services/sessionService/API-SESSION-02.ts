import { getAppLogger } from "../../lib/logger.js";
import { AppError } from "../../middleware/error.js";

const logger = getAppLogger(["services", "session", "API-SESSION-02"]);

// サインイン画面（Gatekeeper）へのリダイレクト先 URL を組み立てる
// Gatekeeper の URL は backend だけが知り、フロントエンドには公開しない
export const buildSigninRedirectUrl = (): string => {
	const baseUrl = process.env.GATEKEEPER_BASE_URL;
	if (!baseUrl) {
		logger.error("GATEKEEPER_BASE_URL が未設定");
		throw new AppError(500, "INTERNAL_SERVER_ERROR", "サーバーエラーが発生しました");
	}

	// 環境変数の末尾スラッシュの有無で URL が変わらないようにする
	const destination = `${baseUrl.replace(/\/+$/, "")}/auth/sign-in`;
	logger.info("リダイレクト完了", { destination });
	return destination;
};
