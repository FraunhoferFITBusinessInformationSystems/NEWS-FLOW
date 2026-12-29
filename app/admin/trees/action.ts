'use server';

import { readPages } from '@/lib/supabase/read-pages';
import { requireAdmin } from '@/lib/supabase/require-admin';
import {
	type AdminTreeRow,
	type AdminTreeValues,
	type TreeArchiveValues,
	type TreeAreaRow,
	buildTreeFields,
	mapAdminTree,
	mapTreeArea,
} from '@/lib/types/admin-tree';
import {
	adminTreeSchema,
	treeArchiveSchema,
} from '@/lib/validations/admin-tree';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const duplicateTree =
	'Für dieses Objekt gibt es bereits einen aktiven Baum mit dieser Baum-Nr.';
const inactiveArea =
	'Inaktive Bewässerungsgebiete können nicht neu zugeordnet werden.';

function revalidateTrees() {
	revalidatePath('/admin/trees');
	revalidatePath('/admin/areas');
	revalidatePath('/admin/sensors');
	revalidatePath('/overview');
	revalidatePath('/dashboard');
}

/** Load the entire register, including archived trees and trees without sensors. */
export async function getAllTrees() {
	const { supabase } = await requireAdmin();
	try {
		const [rows, areaRows] = await Promise.all([
			readPages<AdminTreeRow>((from, to) =>
				supabase
					.from('trees')
					.select(
						'id, site, tree_number, district, type_species, planting_year, easting, northing, irrigation_area_id, is_archived, archived_at, archive_reason, sensors(is_active)',
					)
					.order('id')
					.range(from, to),
			),
			readPages<TreeAreaRow>((from, to) =>
				supabase
					.from('irrigation_areas')
					.select('id, section, area_name, is_active')
					.order('id')
					.range(from, to),
			),
		]);
		const { compare } = new Intl.Collator('de', { numeric: true });
		const areas = areaRows
			.map(mapTreeArea)
			.sort((a, b) => compare(a.label, b.label));
		const areasById = new Map(areas.map((area) => [area.id, area]));
		const trees = rows
			.map((row) =>
				mapAdminTree(row, areasById.get(row.irrigation_area_id ?? '')),
			)
			.sort(
				(a, b) =>
					compare(a.site, b.site) || compare(a.treeNumber, b.treeNumber),
			);
		console.log('getAllTrees erfolgreich');
		return { trees, areas };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Fehler in getAllTrees: ${message}`);
		throw error;
	}
}

/** Create or edit a tree without changing its archive status. */
export async function saveTree(values: AdminTreeValues, id?: string) {
	const { supabase, userId } = await requireAdmin();
	const parsed = adminTreeSchema.safeParse(values);
	if (!parsed.success || !z.string().uuid().optional().safeParse(id).success) {
		return { error: 'Bitte überprüfen Sie die Baumdaten.' };
	}

	const { irrigationAreaId } = parsed.data;
	let existingAreaOnly = false;
	if (irrigationAreaId) {
		const { data, error } = await supabase
			.from('irrigation_areas')
			.select('is_active')
			.eq('id', irrigationAreaId)
			.maybeSingle();
		if (error) {
			console.error(`Fehler in saveTree: ${error.message}`);
			return { error: 'Das Bewässerungsgebiet konnte nicht geprüft werden.' };
		}
		if (!data)
			return { error: 'Das Bewässerungsgebiet ist nicht mehr verfügbar.' };
		existingAreaOnly = !data.is_active;
		if (existingAreaOnly && !id) return { error: inactiveArea };
	}

	const fields = buildTreeFields(parsed.data, userId);
	const query = id
		? supabase.from('trees').update(fields).eq('id', id)
		: supabase.from('trees').insert(fields);
	// Check the existing link in the update itself, not against a stale form value.
	if (existingAreaOnly && irrigationAreaId) {
		query.eq('irrigation_area_id', irrigationAreaId);
	}
	const { data, error } = await query.select('id').maybeSingle();
	if (error) {
		console.error(`Fehler in saveTree: ${error.message}`);
		return {
			error:
				error.code === '23505'
					? duplicateTree
					: 'Der Baum konnte nicht gespeichert werden.',
		};
	}
	if (!data) {
		return {
			error: existingAreaOnly
				? inactiveArea
				: 'Der Baum ist nicht mehr verfügbar.',
		};
	}
	revalidateTrees();
	return { error: null };
}

/** Archive with a reason or restore a tree, guarding against stale status changes. */
export async function setTreeArchived(values: TreeArchiveValues) {
	const { supabase, userId } = await requireAdmin();
	const parsed = treeArchiveSchema.safeParse(values);
	if (!parsed.success) return { error: 'Bitte überprüfen Sie die Eingaben.' };

	const { id, archive, reason } = parsed.data;
	if (archive) {
		const { data, error } = await supabase
			.from('sensors')
			.select('id')
			.eq('tree_id', id)
			.eq('is_active', true)
			.limit(1)
			.maybeSingle();
		if (error) {
			console.error(`Fehler in setTreeArchived: ${error.message}`);
			return { error: 'Die Sensorzuordnung konnte nicht geprüft werden.' };
		}
		if (data) {
			return {
				error:
					'Bitte zuerst alle aktiven Sensoren deaktivieren oder vom Baum trennen.',
			};
		}
	}

	const now = new Date().toISOString();
	const { error } = await supabase
		.from('trees')
		.update({
			is_archived: archive,
			archived_at: archive ? now : null,
			archived_by: archive ? userId : null,
			archive_reason: archive ? reason : null,
			recently_edited_at: now,
			recently_edited_by: userId,
		})
		.eq('id', id)
		.eq('is_archived', !archive)
		.select('id')
		.single();
	if (error) {
		console.error(`Fehler in setTreeArchived: ${error.message}`);
		return {
			error:
				error.code === '23505'
					? duplicateTree
					: 'Der Status konnte nicht geändert werden. Bitte laden Sie die Seite neu.',
		};
	}
	revalidateTrees();
	return { error: null };
}
