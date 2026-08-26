// biome-ignore assist/source/organizeImports: false positive
import { Field } from "@base-ui/react/field";
import { type Control, Controller, type FieldValues, type Path } from "react-hook-form";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../../original/select";
import { cn } from "@/lib/utils";

// ---マスターデータ取得用type---
export type SelectOption = {
	value: string;
	label: string;
};

interface SelectAreaInputProps {
	id?: string;
	label?: string;
	value: string;
	options: SelectOption[];
	onChange: (value: string) => void;
	errorMessage?: string;
	placeholder?: string;
	required?: boolean;
	disabled?: boolean;
	className?: string;
}

const SelectAreaInput = ({
	id,
	label,
	value,
	onChange,
	options,
	errorMessage,
	placeholder,
	required,
	disabled,
	className,
}: SelectAreaInputProps) => {
	const selectedLabel = options.find((opt) => opt.value === value)?.label;
	return (
		<Field.Root invalid={!!errorMessage} className={cn("flex flex-col gap-1.5", className)}>
			{label && (
				<Field.Label className="text-sm font-medium text-foreground">
					{label}
					{required && (
						<span className="ml-1 text-destructive" aria-hidden="true">
							*
						</span>
					)}
				</Field.Label>
			)}
			<Select
				value={value === "" ? null : value}
				onValueChange={(val) => onChange(val ?? "")}
				required={required}
				disabled={disabled}
			>
				<SelectTrigger
					id={id}
					className={cn("w-full", disabled && "bg-gray-100 cursor-not-allowed ")}
				>
					<SelectValue placeholder={placeholder}>{selectedLabel}</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{options.map((option) => (
						<SelectItem key={option.value} value={option.value}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Field.Error match={true} className="text-xs text-destructive">
				{errorMessage}
			</Field.Error>
		</Field.Root>
	);
};

// --- react-hook-form 連携 ---

interface SelectAreaInputFieldProps<T extends FieldValues>
	extends Omit<SelectAreaInputProps, "value" | "onChange" | "errorMessage"> {
	control: Control<T>;
	name: Path<T>;
}

const SelectAreaInputField = <T extends FieldValues>({
	control,
	name,
	...props
}: SelectAreaInputFieldProps<T>) => {
	return (
		<Controller
			control={control}
			name={name}
			render={({ field, fieldState }) => (
				<SelectAreaInput
					value={field.value ?? ""}
					onChange={field.onChange}
					errorMessage={fieldState.error?.message}
					{...props}
				/>
			)}
		/>
	);
};

export type { SelectAreaInputFieldProps, SelectAreaInputProps };
export { SelectAreaInput, SelectAreaInputField };
