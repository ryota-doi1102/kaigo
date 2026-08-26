/** ログ出力用にメールアドレスをマスクする（ローカル部の先頭1文字のみ残す） */
export const maskEmail = (email: string): string => {
	const [local, domain] = email.split("@");
	if (!local || !domain) return "***";
	return `${local[0]}***@${domain}`;
};
