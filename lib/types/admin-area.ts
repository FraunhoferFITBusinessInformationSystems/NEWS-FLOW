import type { Tables } from '@/lib/supabase/supabase';
import type { adminAreaSchema } from '@/lib/validations/admin-area';
import type { z } from 'zod';

/** Editable area fields and new tree assignments for one save. */
export type AdminAreaValues = z.infer<typeof adminAreaSchema>;

/** An existing irrigation area, including areas without a section. */
export type AdminArea = Tables<'irrigation_areas'>;

/** A nonarchived tree with its current assignment and all linked sensors. */
export interface AreaTree
	extends Pick<
		Tables<'trees'>,
		'id' | 'site' | 'tree_number' | 'irrigation_area_id'
	> {
	sensors: Pick<
		Tables<'sensors'>,
		'id' | 'name' | 'is_active' | 'recently_seen_at'
	>[];
}

/** The tree list also includes trees without an irrigation area. */
export interface AdminAreaData {
	areas: AdminArea[];
	trees: AreaTree[];
}

/** Maps a stored area or a new draft to the initial form values. */
export function toAreaValues(area: AdminArea | null): AdminAreaValues {
	return {
		id: area?.id ?? null,
		section: area?.section ?? '',
		name: area?.area_name ?? '',
		description: area?.description ?? '',
		isActive: area?.is_active ?? true,
		treeIds: [],
	};
}
