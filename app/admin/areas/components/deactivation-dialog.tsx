import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { treeCountLabel } from '../labels';

interface DeactivationDialogProps {
	label: string;
	treeCount: number;
	pending: boolean;
	onCancel: () => void;
	onConfirm: () => void;
}

/** Confirms that assignments to inactive areas will be kept. */
export function DeactivationDialog({
	label,
	treeCount,
	pending,
	onCancel,
	onConfirm,
}: DeactivationDialogProps) {
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !pending) onCancel();
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>„{label}“ inaktiv setzen?</DialogTitle>
					<DialogDescription>
						Danach {treeCount === 1 ? 'ist' : 'sind'}{' '}
						{treeCountLabel(treeCount)} einem inaktiven Gebiet zugeordnet. Die
						Gebiete und Zuordnungen werden nicht gelöscht.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter className="gap-2">
					<Button
						type="button"
						variant="outline"
						disabled={pending}
						onClick={onCancel}
					>
						Abbrechen
					</Button>
					<Button type="button" disabled={pending} onClick={onConfirm}>
						{pending ? 'Speichert…' : 'Trotzdem inaktiv setzen'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
