'use server';

import { readPages } from '@/lib/supabase/read-pages';
import { requireAdmin } from '@/lib/supabase/require-admin';
import type {
	AdminArea,
	AdminAreaData,
	AdminAreaValues,
	AreaTree,
} from '@/lib/types/admin-area';
import { adminAreaSchema } from '@/lib/validations/admin-area';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

/** Loads areas and all nonarchived trees, including trees without sensors. */
export async function getAllIrrigationAreas(): Promise<AdminAreaData> {
	const { supabase } = await requireAdmin();
	try {
		const [areas, trees] = await Promise.all([
			readPages<AdminArea>((from, to) =>
				supabase
					.from('irrigation_areas')
					.select('*')
					.order('id')
					.range(from, to),
			),
			readPages<AreaTree>((from, to) =>
				supabase
					.from('trees')
					.select(
						'id, site, tree_number, irrigation_area_id, sensors(id, name, is_active, recently_seen_at)',
					)
					.eq('is_archived', false)
					.order('id')
					.range(from, to),
			),
		]);
		const { compare } = new Intl.Collator('de', { numeric: true });
		areas.sort(
			(a, b) =>
				compare(a.section, b.section) ||
				compare(a.area_name ?? '', b.area_name ?? ''),
		);
		trees.sort(
			(a, b) =>
				compare(a.site ?? '', b.site ?? '') ||
				compare(a.tree_number ?? '', b.tree_number ?? ''),
		);
		console.log('getAllIrrigationAreas erfolgreich');
		return { areas, trees };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Fehler in getAllIrrigationAreas: ${message}`);
		throw error;
	}
}

/** Saves the area and moves selected trees in one database transaction. */
export async function saveIrrigationArea(values: AdminAreaValues) {
	const { supabase } = await requireAdmin();
	const parsed = adminAreaSchema.safeParse(values);
	if (!parsed.success) return { error: 'Bitte überprüfen Sie die Eingaben.' };

	const { id, section, name, description, isActive, treeIds } = parsed.data;
	if (!isActive && treeIds.length) {
		return { error: 'Neue Zuordnungen sind nur bei aktiven Gebieten möglich.' };
	}
	const { data, error } = await supabase.rpc('save_irrigation_area', {
		...(id ? { area_id: id } : {}),
		area_section: section,
		area_label: name,
		area_description: description,
		active: isActive,
		tree_ids: [...new Set(treeIds)],
	});
	if (error || !data) {
		console.error(
			`Fehler in saveIrrigationArea: ${error?.message ?? 'Keine ID erhalten'}`,
		);
		return {
			error:
				error?.code === '23505'
					? 'In diesem Bereich gibt es bereits ein Gebiet mit diesem Namen.'
					: 'Das Gebiet konnte nicht gespeichert werden.',
		};
	}
	revalidatePath('/admin/areas');
	revalidatePath('/admin/trees');
	revalidatePath('/overview');
	revalidatePath('/dashboard');
	return { error: null };
}

/** Updates the entire section, regardless of the search or tab filter. */
export async function setSectionActive(section: string, isActive: boolean) {
	const { supabase } = await requireAdmin();
	const parsed = z
		.object({ section: z.string(), isActive: z.boolean() })
		.safeParse({ section, isActive });
	if (!parsed.success) return { error: 'Ungültiger Bereich oder Status.' };

	const { error, count } = await supabase
		.from('irrigation_areas')
		.update({ is_active: isActive }, { count: 'exact' })
		.eq('section', section);
	if (error || !count) {
		console.error(
			`Fehler in setSectionActive: ${error?.message ?? 'Keine Gebiete gefunden'}`,
		);
		return { error: 'Der Bereich konnte nicht geändert werden.' };
	}
	revalidatePath('/admin/areas');
	revalidatePath('/admin/trees');
	return { error: null };
}
