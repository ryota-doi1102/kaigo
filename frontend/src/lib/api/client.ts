import type { ErrorResponse } from "@shared/types/api";
import { clearTokens, getAccessToken } from "@/lib/auth";

export class ApiError extends Error {
	readonly status: number;
	readonly messages: string[];

	constructor(status: number, messages: string | string[]) {
		const msgs = Array.isArray(messages) ? messages : [messages];
		super(msgs[0] ?? "エラーが発生しました");
		this.status = status;
		this.messages = msgs;
	}
}

export const apiFetch = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
	const token = getAccessToken();

	const response = await fetch(path, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...(options.headers as Record<string, string>),
		},
	});

	if (response.status === 204) return undefined as T;

	if (!response.ok) {
		if (response.status === 401 && token) {
			clearTokens();
			window.location.href = "/sign-in";
			return undefined as T;
		}
		const body = (await response.json()) as ErrorResponse;
		throw new ApiError(response.status, body.error?.messages ?? ["エラーが発生しました"]);
	}

	return response.json() as Promise<T>;
};
