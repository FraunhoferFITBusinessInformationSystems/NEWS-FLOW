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
import { Textarea } from '@/components/ui/textarea';
import {
	type AdminSensor,
	type AdminSensorTree,
	type AdminSensorValues,
	matchStatusLabels,
} from '@/lib/types/admin-sensor';
import { adminSensorSchema } from '@/lib/validations/admin-sensor';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveSensor } from '../action';

interface SensorDialogProps {
	sensor: AdminSensor | null;
	trees: AdminSensorTree[];
	onClose: () => void;
}

/** Edit a soil sensor or create one with a new, permanent identifier. */
export function SensorDialog({ sensor, trees, onClose }: SensorDialogProps) {
	const {
		register,
		control,
		handleSubmit,
		watch,
		setValue,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<AdminSensorValues>({
		resolver: zodResolver(adminSensorSchema),
		defaultValues: {
			id: sensor?.id ?? '',
			name: sensor?.name ?? '',
			isActive: sensor?.isActive ?? true,
			notes: sensor?.notes ?? '',
			matchStatus: sensor?.matchStatus ?? 'unmatched',
			treeId: sensor?.treeId ?? null,
		},
	});
	const [site, setSite] = useState(
		() => trees.find((tree) => tree.id === sensor?.treeId)?.site ?? '',
	);
	const sites = useMemo(
		() => [...new Set(trees.map((tree) => tree.site))],
		[trees],
	);
	const siteTrees = useMemo(() => {
		const { compare } = new Intl.Collator('de', { numeric: true });
		return trees
			.filter((tree) => tree.site === site)
			.sort((a, b) => compare(a.treeNumber, b.treeNumber));
	}, [trees, site]);

	async function onSubmit(values: AdminSensorValues) {
		try {
			const result = await saveSensor(values, sensor?.id);
			if (result.error) {
				setError('root', { message: result.error });
				return;
			}
			toast.success(sensor ? 'Sensor aktualisiert.' : 'Sensor hinzugefügt.');
			onClose();
		} catch {
			setError('root', {
				message: 'Der Sensor konnte nicht gespeichert werden.',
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
						{sensor ? 'Sensor bearbeiten' : 'Sensor hinzufügen'}
					</DialogTitle>
					<DialogDescription>
						Die Sensor-ID verknüpft den Bodenfeuchtesensor mit seinen Messwerten
						und kann nachträglich nicht geändert werden. Eine neue Baumzuordnung
						gilt auch für frühere Messwerte.
					</DialogDescription>
				</DialogHeader>
				<form
					className="space-y-4"
					onSubmit={handleSubmit(onSubmit)}
					noValidate
				>
					<div className="grid gap-2">
						<Label htmlFor="sensor-id">Sensor-ID</Label>
						<Input
							id="sensor-id"
							readOnly={!!sensor}
							required
							aria-invalid={!!errors.id}
							{...register('id')}
						/>
						{errors.id && (
							<p role="alert" className="text-sm text-destructive">
								{errors.id.message}
							</p>
						)}
					</div>
					<div className="grid gap-2">
						<Label htmlFor="sensor-name">Bezeichnung</Label>
						<Input id="sensor-name" {...register('name')} />
					</div>
					<div className="flex items-center gap-2">
						<input
							type="checkbox"
							id="sensor-active"
							{...register('isActive')}
						/>
						<Label htmlFor="sensor-active">Aktiv</Label>
					</div>
					<div className="grid gap-2">
						<Label htmlFor="sensor-match">Zuordnungsstatus</Label>
						<Controller
							control={control}
							name="matchStatus"
							render={({ field }) => (
								<Select
									value={field.value}
									onValueChange={(status) => {
										field.onChange(status);
										if (status !== 'matched')
											setValue('treeId', null, { shouldValidate: true });
									}}
								>
									<SelectTrigger id="sensor-match" ref={field.ref}>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{Object.entries(matchStatusLabels).map(([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						/>
					</div>
					{watch('matchStatus') === 'matched' && (
						<div className="grid gap-2">
							<Label htmlFor="sensor-site">Objekt</Label>
							<Select
								value={site}
								disabled={!sites.length}
								onValueChange={(value) => {
									setSite(value);
									setValue('treeId', null);
								}}
							>
								<SelectTrigger id="sensor-site">
									<SelectValue
										placeholder={
											sites.length
												? 'Objekt auswählen'
												: 'Keine Bäume verfügbar'
										}
									/>
								</SelectTrigger>
								<SelectContent>
									{sites.map((value) => (
										<SelectItem key={value} value={value}>
											{value}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Label htmlFor="sensor-tree">Baum-Nr.</Label>
							<Controller
								control={control}
								name="treeId"
								render={({ field }) => (
									<Select
										disabled={!site}
										value={field.value ?? ''}
										onValueChange={(id) => field.onChange(id || null)}
									>
										<SelectTrigger
											id="sensor-tree"
											ref={field.ref}
											aria-invalid={!!errors.treeId}
										>
											<SelectValue placeholder="Baum auswählen" />
										</SelectTrigger>
										<SelectContent>
											{siteTrees.map((tree) => (
												<SelectItem key={tree.id} value={tree.id}>
													{tree.treeNumber}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								)}
							/>
							{errors.treeId && (
								<p role="alert" className="text-sm text-destructive">
									{errors.treeId.message}
								</p>
							)}
						</div>
					)}
					<div className="grid gap-2">
						<Label htmlFor="sensor-notes">Notizen</Label>
						<Textarea
							id="sensor-notes"
							rows={3}
							aria-invalid={!!errors.notes}
							{...register('notes')}
						/>
						{errors.notes && (
							<p role="alert" className="text-sm text-destructive">
								{errors.notes.message}
							</p>
						)}
					</div>
					{errors.root && (
						<p role="alert" className="text-sm text-destructive">
							{errors.root.message}
						</p>
					)}
					<DialogFooter>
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
