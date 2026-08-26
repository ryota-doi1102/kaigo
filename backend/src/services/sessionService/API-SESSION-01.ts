import type { UserRole } from "@shared/constants/index.js";
import { getAppLogger } from "../../lib/logger.js";
import type { AuthUser } from "../../middleware/auth.js";

const logger = getAppLogger(["services", "session", "API-SESSION-01"]);

export interface SessionInfo {
	id: string;
	email: string;
	role: UserRole;
}

// 認証済みユーザーのセッション情報を返す
// 値はすべて認証コンテキスト（Gatekeeper Introspection のレスポンス）由来で、users テーブルは参照しない
export const getSession = (authUser: AuthUser): SessionInfo => {
	logger.debug("認証検証成功", { userId: authUser.userId });

	const session: SessionInfo = {
		id: authUser.userId,
		email: authUser.email,
		role: authUser.role,
	};

	logger.info("セッション情報取得完了", { userId: authUser.userId });
	return session;
};
