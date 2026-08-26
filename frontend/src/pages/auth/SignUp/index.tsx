import { UserRole } from "@shared/constants/index";
import { FormProvider } from "react-hook-form";
import { Link } from "react-router-dom";
import { EmailInputField } from "@/components/shadcn/custom/input/email";
import { PasswordInputField } from "@/components/shadcn/custom/input/password";
import { SelectAreaInputField } from "@/components/shadcn/custom/input/select";
import { Button } from "@/components/shadcn/original/button";
import { useSignUp } from "./useSignUp";

const roleOptions = [
	{ value: UserRole.MEMBER, label: "一般" },
	{ value: UserRole.ADMIN, label: "管理者" },
];

export const SignUpPage = () => {
	const { form, handleSubmit, error } = useSignUp();
	const { isSubmitting } = form.formState;

	return (
		<div className="flex min-h-screen items-center justify-center px-4">
			<div className="w-full max-w-sm space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground">サインアップ</h1>
					<p className="text-sm text-muted-foreground">新しいアカウントを作成してください</p>
				</div>

				<FormProvider {...form}>
					<form onSubmit={handleSubmit} className="space-y-4" noValidate>
						<EmailInputField name="email" required disabled={isSubmitting} />

						<PasswordInputField name="password" required disabled={isSubmitting} />

						<PasswordInputField
							name="confirmPassword"
							label="パスワード（確認）"
							id="confirmPassword"
							required
							disabled={isSubmitting}
						/>

						<SelectAreaInputField
							control={form.control}
							name="role"
							id="role"
							label="権限"
							placeholder="権限を選択してください"
							options={roleOptions}
							required
							disabled={isSubmitting}
						/>

						{error && (
							<p data-testid="form-error" className="text-sm text-destructive">
								{error}
							</p>
						)}

						<Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
							サインアップ
						</Button>
					</form>
				</FormProvider>

				<p className="text-center text-sm text-muted-foreground">
					すでにアカウントをお持ちの方は
					<Link
						to="/sign-in"
						className="font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400"
					>
						サインイン
					</Link>
				</p>
			</div>
		</div>
	);
};
