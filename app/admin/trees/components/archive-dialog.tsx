'use client';

import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AdminTree, TreeArchiveValues } from '@/lib/types/admin-tree';
import { treeArchiveSchema } from '@/lib/validations/admin-tree';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { setTreeArchived } from '../action';

interface ArchiveDialogProps {
	tree: AdminTree;
	onClose: () => void;
}

/** Request an archive reason or show the previous reason before restoring. */
export function ArchiveDialog({ tree, onClose }: ArchiveDialogProps) {
	const archive = !tree.isArchived;
	const blocked = archive && tree.hasActiveSensor;
	const action = archive ? 'Archivieren' : 'Wiederherstellen';
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<TreeArchiveValues>({
		resolver: zodResolver(treeArchiveSchema),
		defaultValues: { id: tree.id, archive, reason: '' },
	});

	async function onSubmit(values: TreeArchiveValues) {
		try {
			const { error } = await setTreeArchived(values);
			if (error) {
				setError('root', { message: error });
				return;
			}
			toast.success(archive ? 'Baum archiviert.' : 'Baum wiederhergestellt.');
			onClose();
		} catch {
			setError('root', { message: 'Der Status konnte nicht geändert werden.' });
		}
	}

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !isSubmitting) onClose();
			}}
		>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{archive ? 'Baum archivieren' : 'Baum wiederherstellen'}
					</DialogTitle>
					<DialogDescription>
						{tree.site} – Baum-Nr. {tree.treeNumber}
					</DialogDescription>
				</DialogHeader>
				{blocked ? (
					<>
						<p className="text-sm">
							Diesem Baum sind aktive Sensoren zugeordnet. Deaktivieren Sie
							diese zuerst oder lösen Sie die Zuordnung.
						</p>
						<DialogFooter className="gap-2">
							<Button variant="outline" onClick={onClose}>
								Schließen
							</Button>
							<Button asChild>
								<Link href="/admin/sensors">Zur Sensorverwaltung</Link>
							</Button>
						</DialogFooter>
					</>
				) : (
					<form
						noValidate
						className="space-y-4"
						onSubmit={handleSubmit(onSubmit)}
					>
						{archive ? (
							<div className="grid gap-2">
								<Label htmlFor="archive-reason">Archivierungsgrund</Label>
								<Textarea
									id="archive-reason"
									required
									aria-invalid={!!errors.reason}
									aria-describedby={errors.reason ? 'reason-error' : undefined}
									{...register('reason')}
								/>
								{errors.reason && (
									<p id="reason-error" className="text-sm text-destructive">
										{errors.reason.message}
									</p>
								)}
							</div>
						) : (
							<div className="space-y-2 text-sm">
								{tree.archivedAt && (
									<p>
										Archiviert am{' '}
										{new Date(tree.archivedAt).toLocaleDateString('de-DE')}
									</p>
								)}
								<p className="whitespace-pre-wrap break-words">
									Archivierungsgrund: {tree.archiveReason || 'Keine Angabe'}
								</p>
								<p>
									Beim Wiederherstellen wird der Archivierungsgrund gelöscht.
								</p>
							</div>
						)}
						{errors.root && (
							<p role="alert" className="text-sm text-destructive">
								{errors.root.message}
							</p>
						)}
						<DialogFooter className="gap-2">
							<Button
								type="button"
								variant="outline"
								disabled={isSubmitting}
								onClick={onClose}
							>
								Abbrechen
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? `${action}…` : action}
							</Button>
						</DialogFooter>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
