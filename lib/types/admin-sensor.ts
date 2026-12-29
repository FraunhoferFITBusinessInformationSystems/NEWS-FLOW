import type { Tables, TablesUpdate } from '@/lib/supabase/supabase';
import type { adminSensorSchema } from '@/lib/validations/admin-sensor';
import type { z } from 'zod';

/** Editable fields shared by the sensor dialog and the server action. */
export type AdminSensorValues = z.infer<typeof adminSensorSchema>;

/** Consistent assignment labels for the table, filters and editor. */
export const matchStatusLabels: Record<
	AdminSensorValues['matchStatus'],
	string
> = {
	matched: 'Zugeordnet',
	unmatched: 'Nicht zugeordnet',
	not_matchable: 'Nicht zuordenbar',
};

/** A non-archived tree identified by its ID, not just its number within a site. */
export interface AdminSensorTree {
	id: string;
	site: string;
	treeNumber: string;
}

/** Sensor and author columns selected for administration. */
export type AdminSensorRow = Pick<
	Tables<'sensors'>,
	| 'id'
	| 'name'
	| 'is_active'
	| 'notes'
	| 'match_status'
	| 'tree_id'
	| 'matched_at'
	| 'created_at'
	| 'first_seen_at'
	| 'recently_seen_at'
> & {
	author: Pick<Tables<'users'>, 'first_name' | 'last_name'> | null;
};

/** Latest three soil depths and the time range covered by a sensor. */
export type AdminSensorReading = Pick<
	Tables<'v_soil_moisture_latest_earliest_per_sensor'>,
	| 'sensor_id'
	| 'measured_at'
	| 'measured_at_earliest'
	| 'kpa_ch1'
	| 'kpa_ch2'
	| 'kpa_ch3'
	| 'resistance_ch1'
	| 'resistance_ch2'
	| 'resistance_ch3'
>;

/** Table row enriched with current tree details and measurement health. */
export interface AdminSensor extends AdminSensorValues {
	treeLabel: string;
	matchedBy: string;
	matchedAt: string | null;
	createdAt: string;
	firstSeenAt: string | null;
	recentlySeenAt: string | null;
	firstReadingAt: string | null;
	lastReadingAt: string | null;
	warning: 'missing' | 'invalid' | 'stale' | null;
}

function readingWarning(reading?: AdminSensorReading): AdminSensor['warning'] {
	if (!reading?.measured_at) return 'missing';
	if (
		[reading.kpa_ch1, reading.kpa_ch2, reading.kpa_ch3].every(
			(value) => value === null || value === 0,
		)
	) {
		return 'invalid';
	}
	return Date.parse(reading.measured_at) < Date.now() - 7 * 24 * 60 * 60 * 1000
		? 'stale'
		: null;
}

/** Existing assignments can predate match_status, notably in the demo data. */
export function mapAdminSensor(
	row: AdminSensorRow,
	tree?: AdminSensorTree,
	reading?: AdminSensorReading,
): AdminSensor {
	const matchStatus =
		row.tree_id || row.match_status === 'matched'
			? 'matched'
			: row.match_status === 'not_matchable'
				? 'not_matchable'
				: 'unmatched';

	return {
		id: row.id,
		name: row.name ?? '',
		isActive: row.is_active,
		notes: row.notes ?? '',
		matchStatus,
		treeId: tree?.id ?? null,
		treeLabel: tree
			? `${tree.site} – ${tree.treeNumber}`
			: matchStatus === 'matched'
				? 'Baum nicht verfügbar'
				: '–',
		matchedBy: [row.author?.first_name, row.author?.last_name]
			.filter(Boolean)
			.join(' '),
		matchedAt: row.matched_at,
		createdAt: row.created_at,
		firstSeenAt: row.first_seen_at,
		recentlySeenAt: row.recently_seen_at,
		firstReadingAt: reading?.measured_at_earliest ?? null,
		lastReadingAt: reading?.measured_at ?? null,
		warning: row.is_active ? readingWarning(reading) : null,
	};
}

/** Build the writable fields from validated values and a server-resolved tree. */
export function buildSensorFields(
	values: AdminSensorValues,
	tree: AdminSensorTree | null,
	userId: string,
) {
	return {
		name: values.name || null,
		is_active: values.isActive,
		notes: values.notes || null,
		match_status: values.matchStatus,
		tree_id: tree?.id ?? null,
		matched_site: tree?.site ?? null,
		matched_tree_number: tree?.treeNumber ?? null,
		matched_by: userId,
		matched_at: new Date().toISOString(),
	} satisfies TablesUpdate<'sensors'>;
}
