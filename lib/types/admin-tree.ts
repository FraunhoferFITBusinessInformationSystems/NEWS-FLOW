import type { Tables, TablesUpdate } from '@/lib/supabase/supabase';
import type {
	adminTreeSchema,
	treeArchiveSchema,
} from '@/lib/validations/admin-tree';
import type { z } from 'zod';

/** Validated tree fields shared by the editor, server action and CSV import. */
export type AdminTreeValues = z.infer<typeof adminTreeSchema>;

/** Validated archive or restore request for one tree. */
export type TreeArchiveValues = z.infer<typeof treeArchiveSchema>;

/** Register columns, including sensors without any readings. */
export interface AdminTreeRow
	extends Pick<
		Tables<'trees'>,
		| 'id'
		| 'site'
		| 'tree_number'
		| 'district'
		| 'type_species'
		| 'planting_year'
		| 'easting'
		| 'northing'
		| 'irrigation_area_id'
		| 'is_archived'
		| 'archived_at'
		| 'archive_reason'
	> {
	sensors: Pick<Tables<'sensors'>, 'is_active'>[];
}

/** Area names can repeat across sections. Existing links may be inactive. */
export interface TreeArea {
	id: string;
	label: string;
	section: string;
	name: string;
	isActive: boolean;
}

/** Area projection for the tree register. */
export type TreeAreaRow = Pick<
	Tables<'irrigation_areas'>,
	'id' | 'section' | 'area_name' | 'is_active'
>;

/** Format a single label for both the table and the assignment field. */
export function mapTreeArea(row: TreeAreaRow): TreeArea {
	const name = row.area_name || 'Ohne Namen';
	const label = row.section ? `${row.section} / ${name}` : name;
	return {
		id: row.id,
		section: row.section,
		name: row.area_name ?? '',
		label: row.is_active ? label : `${label} (inaktiv)`,
		isActive: row.is_active,
	};
}

/** Existing trees may have incomplete planting or coordinate data. */
export interface AdminTree
	extends Omit<AdminTreeValues, 'plantingYear' | 'easting' | 'northing'> {
	id: string;
	plantingYear: number | null;
	easting: number | null;
	northing: number | null;
	areaLabel: string;
	isArchived: boolean;
	archivedAt: string | null;
	archiveReason: string | null;
	hasActiveSensor: boolean;
}

/** Convert the database projection to a searchable register entry. */
export function mapAdminTree(row: AdminTreeRow, area?: TreeArea): AdminTree {
	return {
		id: row.id,
		site: row.site ?? '',
		treeNumber: row.tree_number ?? '',
		district: row.district ?? '',
		typeSpecies: row.type_species ?? '',
		plantingYear: row.planting_year,
		easting: row.easting,
		northing: row.northing,
		irrigationAreaId: row.irrigation_area_id,
		areaLabel: area?.label ?? '–',
		isArchived: row.is_archived,
		archivedAt: row.archived_at,
		archiveReason: row.archive_reason,
		hasActiveSensor: row.sensors.some((sensor) => sensor.is_active),
	};
}

/** Map validated data to writable columns, using the signed-in editor for attribution. */
export function buildTreeFields(values: AdminTreeValues, userId: string) {
	return {
		site: values.site,
		tree_number: values.treeNumber,
		district: values.district,
		type_species: values.typeSpecies,
		planting_year: values.plantingYear,
		easting: values.easting,
		northing: values.northing,
		irrigation_area_id: values.irrigationAreaId,
		recently_edited_at: new Date().toISOString(),
		recently_edited_by: userId,
	} satisfies TablesUpdate<'trees'>;
}
