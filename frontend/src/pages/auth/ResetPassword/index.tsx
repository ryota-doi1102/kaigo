import { FormProvider } from "react-hook-form";
import { Link } from "react-router-dom";
import { EmailInputField } from "@/components/shadcn/custom/input/email";
import { PasswordInputField } from "@/components/shadcn/custom/input/password";
import { Button } from "@/components/shadcn/original/button";
import { cn } from "@/lib/utils";
import { useResetPassword } from "./useResetPassword";

export const ResetPasswordPage = () => {
	const { step, requestForm, resetForm, onRequestSubmit, onResetSubmit, backToRequest, error } =
		useResetPassword();
	const isRequestSubmitting = requestForm.formState.isSubmitting;
	const isResetSubmitting = resetForm.formState.isSubmitting;

	if (step === "reset") {
		return (
			<div className="flex min-h-screen items-center justify-center px-4">
				<div className="w-full max-w-sm space-y-6">
					<div className="space-y-1 text-center">
						<h1 className="text-2xl font-semibold tracking-tight text-foreground">
							新しいパスワードを設定
						</h1>
						<p className="text-sm text-muted-foreground">新しいパスワードを入力してください</p>
					</div>

					<FormProvider {...resetForm}>
						<form onSubmit={resetForm.handleSubmit(onResetSubmit)} className="space-y-4" noValidate>
							<PasswordInputField name="password" required disabled={isResetSubmitting} />

							<PasswordInputField
								name="confirmPassword"
								label="パスワード（確認）"
								id="confirmPassword"
								required
								disabled={isResetSubmitting}
							/>

							{error && (
								<p data-testid="form-error" className="text-sm text-destructive">
									{error}
								</p>
							)}

							<Button type="submit" className="w-full" size="lg" disabled={isResetSubmitting}>
								パスワードをリセット
							</Button>
						</form>
					</FormProvider>

					<button
						type="button"
						onClick={backToRequest}
						disabled={isResetSubmitting}
						className="block w-full text-center text-sm text-muted-foreground hover:underline underline-offset-4 disabled:opacity-50"
					>
						メールアドレスの入力に戻る
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex min-h-screen items-center justify-center px-4">
			<div className="w-full max-w-sm space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground">
						パスワードリセット
					</h1>
					<p className="text-sm text-muted-foreground">
						登録済みのメールアドレスを入力してください
					</p>
				</div>

				<FormProvider {...requestForm}>
					<form
						onSubmit={requestForm.handleSubmit(onRequestSubmit)}
						className="space-y-4"
						noValidate
					>
						<EmailInputField name="email" required disabled={isRequestSubmitting} />

						{error && (
							<p data-testid="form-error" className="text-sm text-destructive">
								{error}
							</p>
						)}

						<Button type="submit" className="w-full" size="lg" disabled={isRequestSubmitting}>
							リセットトークンを発行
						</Button>
					</form>
				</FormProvider>

				<Link
					to="/sign-in"
					className={cn(
						"block text-center text-sm font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400",
						isRequestSubmitting && "pointer-events-none opacity-50",
					)}
					aria-disabled={isRequestSubmitting}
				>
					サインインへ戻る
				</Link>
			</div>
		</div>
	);
};
