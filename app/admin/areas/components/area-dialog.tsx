import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
	type AdminArea,
	type AdminAreaData,
	type AdminAreaValues,
	toAreaValues,
} from '@/lib/types/admin-area';
import { adminAreaSchema } from '@/lib/validations/admin-area';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveIrrigationArea } from '../action';
import { treeCountLabel } from '../labels';
import { DeactivationDialog } from './deactivation-dialog';
import { TreePicker } from './tree-picker';

interface AreaDialogProps extends AdminAreaData {
	area: AdminArea | null;
	assignedCount: number;
	onClose: () => void;
}

/** Stages tree changes until the whole area form is saved. */
export function AreaDialog({
	area,
	areas,
	trees,
	assignedCount,
	onClose,
}: AreaDialogProps) {
	const [picking, setPicking] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const {
		register,
		control,
		watch,
		setValue,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<AdminAreaValues>({
		defaultValues: toAreaValues(area),
		resolver: zodResolver(adminAreaSchema),
	});
	const [section, name, treeIds, isActive] = watch([
		'section',
		'name',
		'treeIds',
		'isActive',
	]);
	const renamed =
		area &&
		(section.trim() !== area.section || name.trim() !== (area.area_name ?? ''));
	const treeCount = assignedCount + treeIds.length;

	async function save(values: AdminAreaValues) {
		const { error } = await saveIrrigationArea(values);
		if (error) {
			setConfirming(false);
			setError('root', { message: error });
			return;
		}
		toast.success(area ? 'Gebiet gespeichert.' : 'Gebiet angelegt.');
		onClose();
	}

	async function onSubmit(values: AdminAreaValues) {
		if (!values.isActive && treeCount > 0 && area?.is_active) {
			setConfirming(true);
			return;
		}
		await save(values);
	}

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !isSubmitting && !picking && !confirming) onClose();
			}}
		>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{area
							? 'Bewässerungsbereich bearbeiten'
							: 'Bewässerungsbereich anlegen'}
					</DialogTitle>
					<DialogDescription>
						Die Kombination aus Bereich und Name muss eindeutig sein.
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
					<fieldset className="grid gap-4" disabled={isSubmitting}>
						{(['section', 'name'] as const).map((field) => (
							<div key={field} className="grid gap-2">
								<Label htmlFor={`area-${field}`}>
									{field === 'section' ? 'Bereich' : 'Name'} *
								</Label>
								<Input
									id={`area-${field}`}
									required
									aria-invalid={!!errors[field]}
									aria-describedby={
										errors[field] ? `${field}-error` : undefined
									}
									{...register(field)}
								/>
								{errors[field] && (
									<p id={`${field}-error`} className="text-sm text-destructive">
										{errors[field].message}
									</p>
								)}
							</div>
						))}
						{renamed && (
							<output className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
								Sie ändern den Bereich oder Namen für alle zugeordneten Bäume.
								Die Zuordnungen bleiben bestehen.
							</output>
						)}
						<div className="grid gap-2">
							<Label htmlFor="area-description">Beschreibung</Label>
							<Textarea id="area-description" {...register('description')} />
						</div>
						<div className="grid gap-2">
							<Label htmlFor="area-status">Status</Label>
							<Controller
								name="isActive"
								control={control}
								render={({ field }) => (
									<Select
										value={field.value ? 'active' : 'inactive'}
										onValueChange={(value) =>
											field.onChange(value === 'active')
										}
									>
										<SelectTrigger id="area-status">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="active">Aktiv</SelectItem>
											<SelectItem
												value="inactive"
												disabled={treeIds.length > 0}
											>
												Inaktiv
											</SelectItem>
										</SelectContent>
									</Select>
								)}
							/>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<Button
								type="button"
								variant="outline"
								aria-haspopup="dialog"
								disabled={!isActive}
								onClick={() => setPicking(true)}
							>
								Bäume auswählen
							</Button>
							<output className="text-sm text-muted-foreground">
								{treeCountLabel(assignedCount)} zugeordnet
								{treeIds.length > 0 && ` · ${treeIds.length} neu`}
							</output>
						</div>
					</fieldset>
					{errors.root && (
						<p role="alert" className="text-sm text-destructive">
							{errors.root.message}
						</p>
					)}
					<DialogFooter className="gap-2">
						<DialogClose asChild>
							<Button type="button" variant="outline" disabled={isSubmitting}>
								Abbrechen
							</Button>
						</DialogClose>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? 'Speichert…' : 'Speichern'}
						</Button>
					</DialogFooter>
				</form>
				{picking && (
					<TreePicker
						trees={trees}
						areas={areas}
						areaId={area?.id}
						initialIds={treeIds}
						onCancel={() => setPicking(false)}
						onApply={(ids) => {
							setValue('treeIds', ids);
							setPicking(false);
						}}
					/>
				)}
				{confirming && (
					<DeactivationDialog
						label={`${section} / ${name}`}
						treeCount={treeCount}
						pending={isSubmitting}
						onCancel={() => setConfirming(false)}
						onConfirm={handleSubmit(save)}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}
