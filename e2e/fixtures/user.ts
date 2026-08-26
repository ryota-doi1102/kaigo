/**
 * シナリオテスト用のユーザーデータ。
 *
 * サインアップは同一メールアドレスで 409 CONFLICT になるため、
 * 実行ごとに一意なメールアドレスを生成する。
 */

export const VALID_PASSWORD = "Password123";

/** 実行ごとに一意なメールアドレスを生成する */
export const uniqueEmail = (prefix = "e2e"): string => {
	const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	return `${prefix}-${suffix}@example.com`;
};
