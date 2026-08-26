export const invalidTypeMessage = (type: string) => `入力された値が${type}形式ではありません`;
export const requiredMessage = (field: string) => `${field}は必須項目です`;
export const enterMessage = (field: string) => `${field}を入力してください`;
export const selectMessage = (field: string) => `${field}を選択してください`;
export const maxMessage = (field: string, max: number | string) =>
	`${field}は${max}以下で入力してください`;
export const minMessage = (field: string, min: number | string) =>
	`${field}は${min}以上で入力してください`;
export const maxCharsMessage = (field: string, max: number | string) =>
	`${field}は${max}文字以内で入力してください`;
export const minCharsMessage = (field: string, min: number | string) =>
	`${field}は${min}文字以上で入力してください`;
export const maxIntMessage = (field: string, max: number | string) =>
	`${field}は${max}以下の整数で入力してください`;
export const minIntMessage = (field: string, min: number | string) =>
	`${field}は${min}以上の整数で入力してください`;
export const tooLongMessage = (field: string) => `${field}が長すぎます`;
export const formatMessage = (field: string, format: string) =>
	`${field}は${format}形式で入力してください`;
export const invalidFormatMessage = (field: string) => `${field}の形式が正しくありません`;
export const invalidValueMessage = (field: string) => `${field}の値が正しくありません`;
export const allowedCharsMessage = (field: string, chars: string) =>
	`${field}は${chars}で入力してください`;
export const forbiddenCharsMessage = (field: string, chars: string, example?: string) =>
	example
		? `${field}に${chars}は使用できません（例: ${example}）`
		: `${field}に${chars}は使用できません`;
export const digitsMessage = (field: string, digits: number | string) =>
	`${field}は${digits}桁で入力してください`;
export const validEmailMessage = () => "有効なメールアドレスを入力してください";
export const uuidFormatMessage = () => "UUID v4形式で入力してください";
export const alphanumericMessage = () =>
	"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください";
