'use client';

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
import type { AdminStrategy } from '@/lib/types/admin-strategy';
import { adminStrategySchema } from '@/lib/validations/admin-strategy';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveStrategy } from '../action';
import { strategyFields } from '../fields';

function parseNumber(value: string | number | null) {
	return value === '' || value === null ? null : Number(value);
}

/** Edit a single age or choose which strategy applies to a site. */
export function StrategyDialog({
	strategy,
	onClose,
}: { strategy?: AdminStrategy; onClose: () => void }) {
	const site = strategy?.site;
	const {
		register,
		handleSubmit,
		control,
		watch,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<AdminStrategy>({
		resolver: zodResolver(adminStrategySchema),
		defaultValues: strategy ?? { site: null, is_active: false },
	});
	const useSite = watch('is_active');
	const unchangedDefault = site && !useSite && !strategy?.is_active;

	async function onSubmit(values: AdminStrategy) {
		try {
			const { error } = await saveStrategy(values, strategy?.tree_site_age);
			if (error) {
				setError('root', { message: error });
				return;
			}
			onClose();
			toast.success('Strategie gespeichert.');
		} catch {
			setError('root', {
				message: 'Speichern fehlgeschlagen. Bitte versuchen Sie es erneut.',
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
						{site
							? `Strategie für ${site}`
							: strategy
								? 'Strategie bearbeiten'
								: 'Strategie hinzufügen'}
					</DialogTitle>
					<DialogDescription>
						{site
							? 'Wählen Sie, welche Strategie für alle Bäume dieses Objekts gilt.'
							: 'Legen Sie die maximale Saugspannung je Tiefe und die Wassermenge pro Bewässerung fest. Leere Felder bleiben ohne Vorgabe.'}
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
					{site && (
						<div className="grid gap-2">
							<Label htmlFor="strategy-mode">Gültige Strategie</Label>
							<Controller
								name="is_active"
								control={control}
								render={({ field }) => (
									<Select
										value={field.value ? 'site' : 'age'}
										onValueChange={(value) => field.onChange(value === 'site')}
									>
										<SelectTrigger id="strategy-mode" className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="age">Standalter verwenden</SelectItem>
											<SelectItem value="site">
												Objektstrategie verwenden
											</SelectItem>
										</SelectContent>
									</Select>
								)}
							/>
							<p className="text-sm text-muted-foreground">
								{useSite
									? 'Alle drei Sollwerte sind erforderlich. Die Wassermenge ist optional.'
									: 'Jeder Baum erhält die Werte seines Standalters. Gespeicherte Objektwerte bleiben erhalten.'}
							</p>
						</div>
					)}
					{(!site || useSite) && (
						<div className="grid gap-4 sm:grid-cols-2">
							{strategyFields.map(({ name, label }) => {
								const isAge = name === 'tree_site_age';
								if (site && isAge) return null;
								const error = errors[name];
								return (
									<div
										key={name}
										className={
											isAge ? 'grid gap-2 sm:col-span-2' : 'grid gap-2'
										}
									>
										<Label htmlFor={name}>{label}</Label>
										<Input
											id={name}
											type="number"
											step={isAge ? 1 : 'any'}
											min={0}
											required={
												isAge || (!!site && name !== 'irrigation_litres')
											}
											readOnly={isAge && !!strategy}
											aria-invalid={!!error}
											aria-describedby={error ? `${name}-error` : undefined}
											{...register(name, { setValueAs: parseNumber })}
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
					)}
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
						<Button type="submit" disabled={isSubmitting || !!unchangedDefault}>
							{isSubmitting ? 'Speichert…' : 'Speichern'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
