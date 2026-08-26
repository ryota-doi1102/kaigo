import type { UserRoleType } from "@shared/constants/index";
import type { SuccessResponse } from "@shared/types/api";
import { apiFetch } from "./client";

type SigninResult = {
	accessToken: string;
	refreshToken: string;
};

export const signin = async (email: string, password: string): Promise<SigninResult> => {
	const res = await apiFetch<SuccessResponse<SigninResult>>("/api/v1/auth/signin", {
		method: "POST",
		body: JSON.stringify({ email, password }),
	});
	return res.data;
};

export const requestSignup = async (email: string): Promise<{ token: string }> => {
	const res = await apiFetch<SuccessResponse<{ token: string }>>("/api/v1/auth/signup/request", {
		method: "POST",
		body: JSON.stringify({ email }),
	});
	return res.data;
};

export const signup = async (
	token: string,
	email: string,
	password: string,
	role: UserRoleType,
): Promise<{ accessToken: string }> => {
	const res = await apiFetch<SuccessResponse<{ accessToken: string }>>("/api/v1/auth/signup", {
		method: "POST",
		body: JSON.stringify({ token, email, password, role }),
	});
	return res.data;
};

export const requestPasswordReset = async (email: string): Promise<{ token: string }> => {
	const res = await apiFetch<SuccessResponse<{ token: string }>>(
		"/api/v1/auth/password-reset/request",
		{
			method: "POST",
			body: JSON.stringify({ email }),
		},
	);
	return res.data;
};

export const resetPassword = async (token: string, password: string): Promise<void> => {
	await apiFetch<SuccessResponse<null>>("/api/v1/auth/password-reset", {
		method: "POST",
		body: JSON.stringify({ token, password }),
	});
};
