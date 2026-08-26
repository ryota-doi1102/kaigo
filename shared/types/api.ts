/** 共通エラーコード */
export type ErrorCode =
	| "BAD_REQUEST"
	| "UNAUTHORIZED"
	| "FORBIDDEN"
	| "NOT_FOUND"
	| "CONFLICT"
	| "VALIDATION_ERROR"
	| "INTERNAL_SERVER_ERROR";

/** 成功レスポンス */
export type SuccessResponse<T> = {
	status_code: number;
	is_success: true;
	data: T;
};

/** エラーレスポンス */
export type ErrorResponse = {
	status_code: number;
	is_success: false;
	error: {
		code: ErrorCode;
		messages: string[];
	};
};

export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;

export type PaginatedResponse<T> = {
	items: T[];
	total: number;
	page: number;
	perPage: number;
};
