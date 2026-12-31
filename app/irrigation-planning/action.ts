/**
 * Server actions of the irrigation planning. They run on the server only; the
 * page calls them while rendering. All queries use the caller's session, so
 * row level security decides what they may read.
 *
 * @packageDocumentation
 */
'use server';

import { getMultipleTreeTargetValues } from '@/lib/actions/tree-target-values';
import { createClient } from '@/lib/supabase/server';
import {
	type IrrigationAreaRow,
	type IrrigationPlanningArea,
	type IrrigationPlanningReadingRow,
	type IrrigationPlanningTree,
	type IrrigationPlanningTreeRow,
	mapIrrigationPlanningTree,
} from '@/lib/types/irrigation-planning';
import { filterInvalidSensorKpaValues } from '@/lib/utils/sensor-data-validation';

/**
 * Loads all active irrigation areas, sorted by name.
 *
 * @throws Error if the Supabase query fails.
 */
export async function getAllActiveIrrigationAreas(): Promise<
	IrrigationAreaRow[]
> {
	const supabase = await createClient();

	const { data, error } = await supabase
		.from('irrigation_areas')
		.select('id, area_name')
		.eq('is_active', true)
		.order('area_name');

	if (error) {
		console.error(`Fehler in getAllActiveIrrigationAreas: ${error.message}`);
		throw new Error(error.message);
	}

	console.log('getAllActiveIrrigationAreas erfolgreich');
	return data ?? [];
}

/**
 * Loads all trees that are not archived and belong to an irrigation area.
 *
 * @throws Error if the Supabase query fails.
 */
export async function getAllTreesWithIrrigationArea(): Promise<
	IrrigationPlanningTreeRow[]
> {
	const supabase = await createClient();

	const { data, error } = await supabase
		.from('trees')
		.select('id, tree_number, site, irrigation_area_id')
		.eq('is_archived', false)
		.not('irrigation_area_id', 'is', null);

	if (error) {
		console.error(`Fehler in getAllTreesWithIrrigationArea: ${error.message}`);
		throw new Error(error.message);
	}

	console.log('getAllTreesWithIrrigationArea erfolgreich');
	return data ?? [];
}

/**
 * Loads the latest reading of every active sensor that belongs to a tree.
 * Invalid kPa values (resistance above the threshold) are set to null.
 *
 * @throws Error if the Supabase query fails.
 */
export async function getLatestReadingsOfActiveSensors(): Promise<
	IrrigationPlanningReadingRow[]
> {
	const supabase = await createClient();

	const { data, error } = await supabase
		.from('v_soil_moisture_latest_earliest_per_sensor')
		.select(
			'tree_id, tree_site_age, measured_at, kpa_ch1, kpa_ch2, kpa_ch3, resistance_ch1, resistance_ch2, resistance_ch3',
		)
		.eq('is_active', true)
		.not('tree_id', 'is', null);

	if (error) {
		console.error(
			`Fehler in getLatestReadingsOfActiveSensors: ${error.message}`,
		);
		throw new Error(error.message);
	}

	console.log('getLatestReadingsOfActiveSensors erfolgreich');
	return filterInvalidSensorKpaValues(data ?? []);
}

// Sorts by site, then by tree number; numeric collation keeps "2" before "10".
function compareTreesBySiteAndNumber(
	a: IrrigationPlanningTree,
	b: IrrigationPlanningTree,
): number {
	const siteComparison = (a.site ?? '').localeCompare(b.site ?? '', 'de');
	if (siteComparison !== 0) return siteComparison;

	return (a.treeNumber ?? '').localeCompare(b.treeNumber ?? '', 'de', {
		numeric: true,
	});
}

/**
 * Loads the active irrigation areas with their trees and, for every tree with
 * a valid reading, its latest values and targets. Trees without a sensor or
 * without a valid reading are counted in `treeCount` but not listed.
 *
 * @throws Error if one of the queries fails.
 */
export async function fetchIrrigationPlanningAreas(): Promise<
	IrrigationPlanningArea[]
> {
	try {
		const [areas, trees, readings] = await Promise.all([
			getAllActiveIrrigationAreas(),
			getAllTreesWithIrrigationArea(),
			getLatestReadingsOfActiveSensors(),
		]);

		// Keep only readings with at least one valid depth. This runs before a
		// reading is picked per tree, so an invalid newer reading of one sensor
		// does not hide a valid reading of another sensor on the same tree.
		const readingsWithTargets = await getMultipleTreeTargetValues(
			readings.filter(
				(reading) =>
					reading.kpa_ch1 !== null ||
					reading.kpa_ch2 !== null ||
					reading.kpa_ch3 !== null,
			),
		);

		// Several sensors can point to the same tree (for example after a sensor
		// was swapped); the card shows the most recent valid reading.
		const readingByTreeId = new Map<
			string,
			(typeof readingsWithTargets)[number]
		>();
		for (const reading of readingsWithTargets) {
			if (!reading.tree_id) continue;
			const existing = readingByTreeId.get(reading.tree_id);
			if (
				!existing ||
				(reading.measured_at ?? '') > (existing.measured_at ?? '')
			) {
				readingByTreeId.set(reading.tree_id, reading);
			}
		}

		const result = areas.map((area) => {
			const areaTrees = trees.filter(
				(tree) => tree.irrigation_area_id === area.id,
			);
			const treesWithReadings = areaTrees
				.flatMap((tree) => {
					const reading = readingByTreeId.get(tree.id);
					return reading ? [mapIrrigationPlanningTree(tree, reading)] : [];
				})
				.sort(compareTreesBySiteAndNumber);

			return {
				areaId: area.id,
				areaName: area.area_name,
				treeCount: areaTrees.length,
				treesWithReadings,
			};
		});

		console.log('fetchIrrigationPlanningAreas erfolgreich');
		return result;
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Fehler in fetchIrrigationPlanningAreas: ${message}`);
		throw error;
	}
}
