import { FormProvider } from "react-hook-form";
import { Link } from "react-router-dom";
import { EmailInputField } from "@/components/shadcn/custom/input/email";
import { PasswordInputField } from "@/components/shadcn/custom/input/password";
import { Button } from "@/components/shadcn/original/button";
import { cn } from "@/lib/utils";
import { useSignIn } from "./useSignIn";

export const SignInPage = () => {
	const { form, handleSubmit, error } = useSignIn();
	const { isSubmitting } = form.formState;

	return (
		<div className="flex min-h-screen items-center justify-center px-4">
			<div className="w-full max-w-sm space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground">サインイン</h1>
					<p className="text-sm text-muted-foreground">アカウントにサインインしてください</p>
				</div>

				<FormProvider {...form}>
					<form onSubmit={handleSubmit} className="space-y-4" noValidate>
						<EmailInputField name="email" required disabled={isSubmitting} />

						<div className="space-y-1.5">
							<PasswordInputField name="password" required disabled={isSubmitting} />
						</div>

						{error && (
							<p data-testid="form-error" className="text-sm text-destructive">
								{error}
							</p>
						)}

						<Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
							サインイン
						</Button>
					</form>
				</FormProvider>

				<Link
					to="/reset-password"
					className={cn(
						"text-sm font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400",
						isSubmitting && "pointer-events-none opacity-50",
					)}
					aria-disabled={isSubmitting}
				>
					パスワードをお忘れですか？
				</Link>

				<p className="text-center text-sm text-muted-foreground">
					アカウントをお持ちでない方は
					<Link
						to="/sign-up"
						className={cn(
							"font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400",
							isSubmitting && "pointer-events-none opacity-50",
						)}
						aria-disabled={isSubmitting}
					>
						サインアップ
					</Link>
				</p>
			</div>
		</div>
	);
};
