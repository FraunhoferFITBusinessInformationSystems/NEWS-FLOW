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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import type {
	AdminTree,
	AdminTreeValues,
	TreeArea,
} from '@/lib/types/admin-tree';
import { adminTreeSchema } from '@/lib/validations/admin-tree';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveTree } from '../action';

const fields = [
	{ name: 'site', label: 'Objekt', type: 'text' },
	{ name: 'treeNumber', label: 'Baum-Nr.', type: 'text' },
	{ name: 'district', label: 'Bezirk', type: 'text' },
	{ name: 'typeSpecies', label: 'Gattung/Art', type: 'text' },
	{ name: 'plantingYear', label: 'Pflanzjahr', type: 'number' },
	{ name: 'easting', label: 'Rechtswert (m)', type: 'number' },
	{ name: 'northing', label: 'Hochwert (m)', type: 'number' },
] as const;

interface TreeDialogProps {
	tree: AdminTree | null;
	areas: TreeArea[];
	onClose: () => void;
}

/** Create or edit a tree while preserving a previous inactive assignment. */
export function TreeDialog({ tree, areas, onClose }: TreeDialogProps) {
	const {
		control,
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<AdminTreeValues>({
		resolver: zodResolver(adminTreeSchema),
		defaultValues: {
			site: tree?.site ?? '',
			treeNumber: tree?.treeNumber ?? '',
			district: tree?.district ?? '',
			typeSpecies: tree?.typeSpecies ?? '',
			plantingYear: tree?.plantingYear ?? undefined,
			easting: tree?.easting ?? undefined,
			northing: tree?.northing ?? undefined,
			irrigationAreaId: tree?.irrigationAreaId ?? null,
		},
	});

	async function onSubmit(values: AdminTreeValues) {
		try {
			const { error } = await saveTree(values, tree?.id);
			if (error) {
				setError('root', { message: error });
				return;
			}
			toast.success(tree ? 'Baum aktualisiert.' : 'Baum hinzugefügt.');
			onClose();
		} catch {
			setError('root', {
				message: 'Der Baum konnte nicht gespeichert werden.',
			});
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
						{tree ? 'Baum bearbeiten' : 'Baum hinzufügen'}
					</DialogTitle>
					<DialogDescription>
						Geben Sie die Koordinaten in UTM Zone 32N an. Nur das
						Bewässerungsgebiet ist optional.
					</DialogDescription>
				</DialogHeader>
				<form
					noValidate
					className="space-y-4"
					onSubmit={handleSubmit(onSubmit)}
				>
					<div className="grid gap-4 sm:grid-cols-2">
						{fields.map(({ name, label, type }) => {
							const error = errors[name];
							return (
								<div
									key={name}
									className={
										name === 'plantingYear'
											? 'grid gap-2 sm:col-span-2'
											: 'grid gap-2'
									}
								>
									<Label htmlFor={name}>{label}</Label>
									<Input
										id={name}
										type={type}
										step={
											name === 'easting' || name === 'northing'
												? 'any'
												: undefined
										}
										required
										aria-invalid={!!error}
										aria-describedby={error ? `${name}-error` : undefined}
										{...register(
											name,
											type === 'number' ? { valueAsNumber: true } : {},
										)}
									/>
									{error && (
										<p
											id={`${name}-error`}
											className="text-sm text-destructive"
										>
											{error.message}
										</p>
									)}
								</div>
							);
						})}
					</div>
					<div className="grid gap-2">
						<Label htmlFor="tree-area">Bewässerungsgebiet</Label>
						<Controller
							control={control}
							name="irrigationAreaId"
							render={({ field }) => (
								<Select
									value={field.value ?? 'none'}
									onValueChange={(id) =>
										field.onChange(id === 'none' ? null : id)
									}
								>
									<SelectTrigger
										id="tree-area"
										ref={field.ref}
										aria-invalid={!!errors.irrigationAreaId}
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Ohne Zuordnung</SelectItem>
										{areas
											.filter(
												(area) =>
													area.isActive || area.id === tree?.irrigationAreaId,
											)
											.map((area) => (
												<SelectItem
													key={area.id}
													value={area.id}
													disabled={!area.isActive}
												>
													{area.label}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							)}
						/>
						{errors.irrigationAreaId && (
							<p role="alert" className="text-sm text-destructive">
								{errors.irrigationAreaId.message}
							</p>
						)}
					</div>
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
							{isSubmitting ? 'Speichern…' : 'Speichern'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
