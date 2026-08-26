import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema } from "@shared/schemas/auth";
import { maskEmail } from "@shared/utils";
import { useCallback, useState } from "react";
import { type DefaultValues, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { requestSignup, signup } from "@/lib/api/auth";
import { getAppLogger } from "@/lib/logger";

const logger = getAppLogger(["screens", "SCR-AUTH-02"]);

export const signUpSchema = z
	.object({
		email: signupSchema.shape.email,
		password: z
			.string({ required_error: "パスワードを入力してください" })
			.min(1, "パスワードを入力してください")
			.min(8, "パスワードは8文字以上で入力してください")
			.max(255, "パスワードは255文字以内で入力してください")
			.regex(
				/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]+$/,
				"半角英数字（大文字・小文字・数字をそれぞれ1文字以上含む）で入力してください",
			),
		confirmPassword: z
			.string({ required_error: "パスワードを再入力してください" })
			.min(1, "パスワードを再入力してください"),
		role: signupSchema.shape.role,
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "パスワードが一致しません",
		path: ["confirmPassword"],
	});

type SignUpSchema = z.infer<typeof signUpSchema>;

const defaultValues: DefaultValues<SignUpSchema> = {
	email: "",
	password: "",
	confirmPassword: "",
	role: undefined,
};

export const useSignUp = () => {
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);

	const form = useForm<SignUpSchema>({
		resolver: zodResolver(signUpSchema),
		defaultValues,
	});

	const onSubmit = useCallback(
		async (data: SignUpSchema) => {
			logger.debug("サインアップボタン押下", { email: maskEmail(data.email) });
			setError(null);
			try {
				logger.debug("サインアップリクエスト API を送信", { email: maskEmail(data.email) });
				const { token } = await requestSignup(data.email);
				logger.debug("サインアップ API を送信", { email: maskEmail(data.email) });
				await signup(token, data.email, data.password, data.role);
				logger.debug("画面遷移", { to: "/sign-in" });
				navigate("/sign-in");
			} catch (err) {
				logger.error("サインアップAPI失敗", {
					email: maskEmail(data.email),
					message: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
				setError(err instanceof Error ? err.message : "サインアップに失敗しました");
			}
		},
		[navigate],
	);

	return {
		form,
		handleSubmit: form.handleSubmit(onSubmit),
		error,
	};
};
