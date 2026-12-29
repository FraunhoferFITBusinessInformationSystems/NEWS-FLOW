'use server';

import { readPages } from '@/lib/supabase/read-pages';
import { requireAdmin } from '@/lib/supabase/require-admin';
import {
	type AdminSensorReading,
	type AdminSensorRow,
	type AdminSensorTree,
	type AdminSensorValues,
	buildSensorFields,
	mapAdminSensor,
} from '@/lib/types/admin-sensor';
import { filterInvalidSensorKpaValues } from '@/lib/utils/sensor-data-validation';
import { adminSensorSchema } from '@/lib/validations/admin-sensor';
import { revalidatePath } from 'next/cache';

function assignableTreesQuery(
	supabase: Awaited<ReturnType<typeof requireAdmin>>['supabase'],
) {
	return supabase
		.from('trees')
		.select('id, site, treeNumber:tree_number')
		.eq('is_archived', false)
		.neq('site', '')
		.neq('tree_number', '');
}

/** Load the register separately from readings so new sensors are visible too. */
export async function getAllSensors() {
	const { supabase } = await requireAdmin();
	const [sensors, readings, trees] = await Promise.all([
		readPages<AdminSensorRow>((from, to) =>
			supabase
				.from('sensors')
				.select(
					'id, name, is_active, notes, match_status, tree_id, matched_at, created_at, first_seen_at, recently_seen_at, author:users!sensors_matched_by_fkey(first_name, last_name)',
				)
				.order('name', { nullsFirst: false })
				.order('id')
				.range(from, to)
				.overrideTypes<AdminSensorRow[], { merge: false }>(),
		),
		readPages<AdminSensorReading>((from, to) =>
			supabase
				.from('v_soil_moisture_latest_earliest_per_sensor')
				.select(
					'sensor_id, measured_at, measured_at_earliest, kpa_ch1, kpa_ch2, kpa_ch3, resistance_ch1, resistance_ch2, resistance_ch3',
				)
				.order('sensor_id')
				.range(from, to),
		),
		readPages<AdminSensorTree>((from, to) =>
			assignableTreesQuery(supabase)
				.order('site')
				.order('id')
				.range(from, to)
				.overrideTypes<AdminSensorTree[], { merge: false }>(),
		),
	]).catch((error: Error) => {
		console.error(`Fehler in getAllSensors: ${error.message}`);
		throw error;
	});

	const treesById = new Map(trees.map((tree) => [tree.id, tree]));
	const readingsById = new Map(
		filterInvalidSensorKpaValues(readings).map((reading) => [
			reading.sensor_id,
			reading,
		]),
	);
	console.log('getAllSensors erfolgreich');
	return {
		trees,
		sensors: sensors.map((row) =>
			mapAdminSensor(
				row,
				row.tree_id ? treesById.get(row.tree_id) : undefined,
				readingsById.get(row.id),
			),
		),
	};
}

/** Create or edit a soil sensor without changing an existing sensor's identifier. */
export async function saveSensor(
	values: AdminSensorValues,
	originalId?: string,
) {
	const { supabase, userId } = await requireAdmin();
	const parsed = adminSensorSchema.safeParse(values);
	if (!parsed.success) {
		return { error: 'Bitte überprüfen Sie die Sensordaten.' };
	}

	const { id, treeId } = parsed.data;
	if (originalId !== undefined && originalId !== id) {
		return { error: 'Die Sensor-ID kann nicht geändert werden.' };
	}

	let tree: AdminSensorTree | null = null;
	if (treeId) {
		const { data, error } = await assignableTreesQuery(supabase)
			.eq('id', treeId)
			.maybeSingle<AdminSensorTree>();
		if (error) {
			console.error(`Fehler in saveSensor: ${error.message}`);
			return { error: 'Der Baum konnte nicht geprüft werden.' };
		}
		if (!data)
			return { error: 'Der ausgewählte Baum ist nicht mehr verfügbar.' };
		tree = data;
	}

	const fields = buildSensorFields(parsed.data, tree, userId);
	const query =
		originalId === undefined
			? supabase
					.from('sensors')
					.insert({ id, sensor_type: 'soil_moisture', ...fields })
			: supabase.from('sensors').update(fields).eq('id', id);
	const { error } = await query.select('id').single();
	if (error) {
		console.error(`Fehler in saveSensor: ${error.message}`);
		return {
			error:
				error.code === '23505'
					? 'Diese Sensor-ID ist bereits vergeben.'
					: 'Der Sensor konnte nicht gespeichert werden.',
		};
	}

	revalidatePath('/admin/sensors');
	revalidatePath('/admin/areas');
	revalidatePath('/admin/trees');
	revalidatePath('/overview');
	revalidatePath('/dashboard');
	return { error: null };
}
