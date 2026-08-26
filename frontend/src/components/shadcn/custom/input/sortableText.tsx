// SortableRow.tsx
// biome-ignore assist/source/organizeImports: false positive
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { TextInputField } from "@/components/shadcn/custom/input/text";
import { Button } from "@/components/shadcn/original/button";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

type SortableRowProps<T extends FieldValues> = {
	id: string;
	control: Control<T>;
	name: FieldPath<T>;
	disabled?: boolean;
	onClick: () => void;
};

export const InputSortableText = <T extends FieldValues>({
	id,
	control,
	name,
	disabled,
	onClick,
}: SortableRowProps<T>) => {
	const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
		id,
	});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1,
	};

	return (
		<div ref={setNodeRef} style={style} className="mb-4 flex items-center gap-2">
			{/* ドラッグハンドル */}
			<button
				type="button"
				className="cursor-grab p-1 text-gray-400 hover:text-gray-600"
				{...attributes}
				{...listeners}
			>
				<GripVertical size={20} />
			</button>

			{/* 入力フィールド */}
			<div className="flex  gap-2 mb-2 w-full">
				<div className="flex-1 touch-none">
					<TextInputField
						control={control}
						name={name}
						id={name}
						type="text"
						disabled={disabled}
						{...attributes}
						{...listeners}
					/>
				</div>
				<Button type="button" variant="outline" onClick={onClick} disabled={disabled}>
					追加
				</Button>
			</div>
		</div>
	);
};
