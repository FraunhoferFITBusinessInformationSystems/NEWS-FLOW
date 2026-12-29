'use server';

import { createHash, randomUUID } from 'node:crypto';
import { readPages } from '@/lib/supabase/read-pages';
import { requireAdmin } from '@/lib/supabase/require-admin';
import type {
	ImportLookup,
	ImportPreview,
	Register,
} from '@/lib/types/admin-csv';
import { buildSensorFields } from '@/lib/types/admin-sensor';
import { buildTreeFields } from '@/lib/types/admin-tree';
import { prepareImport } from '@/lib/utils/admin-csv';
import { csvUploadSchema } from '@/lib/validations/admin-csv';
import { revalidatePath } from 'next/cache';

async function getImportLookup(
	supabase: Awaited<ReturnType<typeof requireAdmin>>['supabase'],
	kind: Register,
): Promise<ImportLookup> {
	try {
		const [trees, areas, sensors] = await Promise.all([
			readPages((from, to) =>
				supabase
					.from('trees')
					.select('id,site,tree_number,is_archived,irrigation_area_id')
					.order('id')
					.range(from, to),
			),
			kind === 'trees'
				? readPages((from, to) =>
						supabase
							.from('irrigation_areas')
							.select('id,section,area_name,is_active')
							.order('id')
							.range(from, to),
					)
				: [],
			kind === 'sensors'
				? readPages((from, to) =>
						supabase
							.from('sensors')
							.select('id,name,notes,tree_id,match_status,sensor_type')
							.order('id')
							.range(from, to),
					)
				: [],
		]);
		console.log('getImportLookup erfolgreich');
		return { trees, areas, sensors };
	} catch (error) {
		console.error(
			`Fehler in getImportLookup: ${error instanceof Error ? error.message : String(error)}`,
		);
		throw error;
	}
}

/** Rebuild the preview on confirmation; never trust client-provided IDs or rows. */
export async function importCsv(
	kind: Register,
	file: File,
	version?: string,
): Promise<
	{ error: string } | { preview: ImportPreview } | { imported: number }
> {
	const { supabase, userId } = await requireAdmin();
	if (
		(kind !== 'trees' && kind !== 'sensors') ||
		!csvUploadSchema.safeParse({ file }).success
	) {
		return { error: 'Ungültige Datei oder Dateigröße.' };
	}
	const lookup = await getImportLookup(supabase, kind);
	const result = prepareImport(kind, await file.text(), lookup);
	if (!result.rows) return { error: result.error };
	const { rows } = result;
	const currentVersion = createHash('sha256')
		.update(JSON.stringify(rows))
		.digest('hex');
	if (!version) {
		const updated = rows.filter((row) => row.existingId).length;
		return {
			preview: {
				created: rows.length - updated,
				updated,
				version: currentVersion,
				sample: rows
					.slice(0, 10)
					.map((row) => `${row.existingId ? 'Ändern' : 'Neu'}: ${row.label}`),
			},
		};
	}
	if (currentVersion !== version) {
		return {
			error: 'Die Zuordnungen haben sich geändert. Bitte erneut prüfen.',
		};
	}

	// One statement per file: a failed row rolls back the entire import.
	const { error } =
		kind === 'trees'
			? await supabase.from('trees').upsert(
					rows
						.filter((row) => row.kind === 'trees')
						.map((row) => ({
							id: row.existingId ?? randomUUID(),
							...buildTreeFields(row.values, userId),
						})),
				)
			: await supabase.from('sensors').upsert(
					rows
						.filter((row) => row.kind === 'sensors')
						.map((row) => ({
							id: row.values.id,
							sensor_type: row.sensorType,
							...buildSensorFields(row.values, row.tree, userId),
						})),
				);
	if (error) {
		console.error(`Fehler in importCsv: ${error.message}`);
		return {
			error:
				'Import fehlgeschlagen. Bitte Zuordnungen und Duplikate prüfen. Es wurde nichts übernommen.',
		};
	}
	revalidatePath('/admin', 'layout');
	revalidatePath('/overview');
	revalidatePath('/dashboard');
	return { imported: rows.length };
}
