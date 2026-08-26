/**
 * backend でルートに適用する認証系スキーマ。
 * 現時点では shared のスキーマをそのまま使う。base64 画像・nullable 化などの
 * backend 固有の拡張が必要になったら、ここで omit / extend して派生させる
 * （`docs/rules/coding/api.md` の「shared/schemas/ と backend/src/schemas/ の使い分け」）。
 */
export {
	passwordResetRequestSchema,
	passwordResetSchema,
	refreshSchema,
	signinSchema,
	signupRequestSchema,
	signupSchema,
} from "@shared/schemas/auth.js";
