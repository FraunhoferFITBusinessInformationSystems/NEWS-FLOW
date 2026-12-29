import type { Tables } from '@/lib/supabase/supabase';
import type { TreeAreaRow } from '@/lib/types/admin-tree';
import type { csvColumns } from '@/lib/validations/admin-csv';

/** Registers with CSV import support. */
export type Register = keyof typeof csvColumns;

/** Only fields needed to resolve keys and retain assignments during import. */
export interface ImportLookup {
	trees: Pick<
		Tables<'trees'>,
		'id' | 'site' | 'tree_number' | 'is_archived' | 'irrigation_area_id'
	>[];
	areas: TreeAreaRow[];
	sensors: Pick<
		Tables<'sensors'>,
		'id' | 'name' | 'notes' | 'tree_id' | 'match_status' | 'sensor_type'
	>[];
}

/** A preview must be confirmed before the action may write any rows. */
export interface ImportPreview {
	created: number;
	updated: number;
	sample: string[];
	version: string;
}
