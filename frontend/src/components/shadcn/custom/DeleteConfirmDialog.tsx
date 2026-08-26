import { Button } from "@/components/shadcn/original/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/shadcn/original/dialog";

type Props = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
	isSubmitting: boolean;
};

export const DeleteConfirmDialog = ({ open, onOpenChange, onConfirm, isSubmitting }: Props) => {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent showCloseButton={false}>
				<DialogHeader>
					<DialogTitle>記事を削除しますか？</DialogTitle>
					<DialogDescription>本当に削除してよろしいですか？</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						キャンセル
					</Button>
					<Button variant="destructive" onClick={onConfirm} disabled={isSubmitting}>
						OK
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
