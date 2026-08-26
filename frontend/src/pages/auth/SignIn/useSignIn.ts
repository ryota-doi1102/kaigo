import { zodResolver } from "@hookform/resolvers/zod";
import { type SigninFormInput, signinFormSchema } from "@shared/schemas/auth";
import { maskEmail } from "@shared/utils";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { signin } from "@/lib/api/auth";
import { setTokens } from "@/lib/auth";
import { getAppLogger } from "@/lib/logger";

const logger = getAppLogger(["screens", "SCR-AUTH-01"]);

const defaultValues: SigninFormInput = {
	email: "",
	password: "",
};

export const useSignIn = () => {
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);

	const form = useForm<SigninFormInput>({
		resolver: zodResolver(signinFormSchema),
		defaultValues,
	});

	const onSubmit = useCallback(
		async (data: SigninFormInput) => {
			logger.debug("サインインボタン押下", { email: maskEmail(data.email) });
			setError(null);
			try {
				logger.debug("サインイン API リクエストを送信", { email: maskEmail(data.email) });
				const result = await signin(data.email, data.password);
				logger.debug("レスポンスのトークンを検証", { email: maskEmail(data.email) });
				if (!result.accessToken || !result.refreshToken) {
					throw new Error("サーバーエラーが発生しました");
				}
				setTokens(result.accessToken, result.refreshToken);
				logger.debug("トークンを保存", { email: maskEmail(data.email) });
				logger.debug("画面遷移", { to: "/" });
				navigate("/");
			} catch (err) {
				logger.error("サインインAPI失敗", {
					email: maskEmail(data.email),
					message: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
				setError(err instanceof Error ? err.message : "サインインに失敗しました");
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
