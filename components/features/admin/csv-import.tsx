'use client';

import { importCsv } from '@/app/admin/action';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ImportPreview, Register } from '@/lib/types/admin-csv';
import { csvColumns, csvUploadSchema } from '@/lib/validations/admin-csv';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

/** Upload, review and explicitly confirm one register import. */
export function CsvImport({ kind }: { kind: Register }) {
	const [open, setOpen] = useState(false);
	const [preview, setPreview] = useState<ImportPreview | null>(null);
	const {
		control,
		handleSubmit,
		setError,
		reset,
		clearErrors,
		formState: { errors, isSubmitting },
	} = useForm<z.infer<typeof csvUploadSchema>>({
		resolver: zodResolver(csvUploadSchema),
	});

	function changeOpen(next: boolean) {
		reset();
		setPreview(null);
		setOpen(next);
	}

	async function submit({ file }: z.infer<typeof csvUploadSchema>) {
		try {
			const result = await importCsv(kind, file, preview?.version);
			if ('preview' in result) {
				setPreview(result.preview);
			} else if ('error' in result) {
				setPreview(null);
				setError('root', { message: result.error });
			} else {
				toast.success(`Import abgeschlossen: ${result.imported} Datensätze.`);
				changeOpen(false);
			}
		} catch {
			setPreview(null);
			setError('root', {
				message: 'Import nicht bestätigt. Bitte den Datenbestand prüfen.',
			});
		}
	}

	const template = `\uFEFF${csvColumns[kind].join(';')}\r\n`;
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!isSubmitting) changeOpen(next);
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline">
					<Upload aria-hidden /> CSV importieren
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{kind === 'trees' ? 'Baumdaten' : 'Sensoren'} importieren
					</DialogTitle>
					<DialogDescription>
						{kind === 'trees'
							? 'Abgleich über Objekt und Baum-Nr. Koordinaten in UTM 32N. Bereich und Gebiet wie in der Verwaltung angeben.'
							: 'Abgleich über Sensor-ID. Aktiv: ja oder nein. Die Zuordnung zu Objekt und Baum-Nr. gilt auch für frühere Messwerte.'}{' '}
						Leere Zuordnungen und fehlende Datensätze bleiben unverändert.
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4" onSubmit={handleSubmit(submit)}>
					<Button asChild variant="link" className="px-0">
						<a
							href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}
							download={`${kind === 'trees' ? 'Bäume' : 'Sensoren'}-Vorlage.csv`}
						>
							CSV-Vorlage herunterladen
						</a>
					</Button>
					<div className="grid gap-2">
						<Label htmlFor={`${kind}-file`}>
							CSV-Datei (UTF-8, bis 800 KiB und 5.000 Einträge)
						</Label>
						<Controller
							name="file"
							control={control}
							render={({ field }) => (
								<Input
									id={`${kind}-file`}
									type="file"
									accept=".csv,text/csv"
									disabled={isSubmitting}
									ref={field.ref}
									onChange={(event) => {
										setPreview(null);
										clearErrors();
										field.onChange(event.target.files?.[0] ?? null);
									}}
								/>
							)}
						/>
					</div>
					{preview && (
						<div
							className="rounded-md border p-3 text-sm space-y-2"
							aria-live="polite"
						>
							<p className="font-medium">
								Neu: {preview.created} · Aktualisieren: {preview.updated}
							</p>
							<p>Vorschau der ersten {preview.sample.length} Einträge:</p>
							<ul className="break-words">
								{preview.sample.map((line) => (
									<li key={line}>{line}</li>
								))}
							</ul>
						</div>
					)}
					{(errors.file || errors.root) && (
						<p role="alert" className="text-sm text-destructive">
							{errors.file?.message ?? errors.root?.message}
						</p>
					)}
					<DialogFooter className="gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={isSubmitting}
							onClick={() => changeOpen(false)}
						>
							Abbrechen
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting
								? 'Bitte warten…'
								: preview
									? 'Import bestätigen'
									: 'Datei prüfen'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
