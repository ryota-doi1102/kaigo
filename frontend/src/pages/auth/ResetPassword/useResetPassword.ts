import { zodResolver } from "@hookform/resolvers/zod";
import { passwordResetRequestSchema } from "@shared/schemas/auth";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { requestPasswordReset, resetPassword } from "@/lib/api/auth";

type RequestFormValues = z.infer<typeof passwordResetRequestSchema>;

export const resetFormSchema = z
	.object({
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
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "パスワードが一致しません",
		path: ["confirmPassword"],
	});

type ResetFormValues = z.infer<typeof resetFormSchema>;

export const useResetPassword = () => {
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const [resetToken, setResetToken] = useState<string | null>(null);

	const requestForm = useForm<RequestFormValues>({
		resolver: zodResolver(passwordResetRequestSchema),
		defaultValues: { email: "" },
	});

	const resetForm = useForm<ResetFormValues>({
		resolver: zodResolver(resetFormSchema),
		defaultValues: { password: "", confirmPassword: "" },
	});

	const onRequestSubmit = useCallback(async (data: RequestFormValues) => {
		setError(null);
		try {
			const result = await requestPasswordReset(data.email);
			setResetToken(result.token);
		} catch (err) {
			setError(err instanceof Error ? err.message : "リクエストに失敗しました");
		}
	}, []);

	const onResetSubmit = useCallback(
		async (data: ResetFormValues) => {
			if (!resetToken) return;
			setError(null);
			try {
				await resetPassword(resetToken, data.password);
				navigate("/sign-in");
			} catch (err) {
				setError(err instanceof Error ? err.message : "パスワードリセットに失敗しました");
			}
		},
		[resetToken, navigate],
	);

	const backToRequest = useCallback(() => {
		setResetToken(null);
		setError(null);
	}, []);

	return {
		step: resetToken ? ("reset" as const) : ("request" as const),
		requestForm,
		resetForm,
		onRequestSubmit,
		onResetSubmit,
		backToRequest,
		error,
	};
};
