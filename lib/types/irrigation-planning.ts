import type { TreeWithTargetValues } from '@/lib/types/irrigation-targets';

/** Row of `irrigation_areas`, limited to the columns the planning page reads. */
export interface IrrigationAreaRow {
	id: string;
	area_name: string | null;
}

/** Row of `trees`, limited to the columns the planning page reads. */
export interface IrrigationPlanningTreeRow {
	id: string;
	tree_number: string | null;
	site: string | null;
	irrigation_area_id: string | null;
}

/**
 * Latest reading of an active sensor from
 * `v_soil_moisture_latest_earliest_per_sensor`, limited to the columns the
 * planning page reads. The resistance columns are only needed to filter
 * invalid kPa values.
 */
export interface IrrigationPlanningReadingRow {
	tree_id: string | null;
	tree_site_age: number | null;
	measured_at: string | null;
	kpa_ch1: number | null;
	kpa_ch2: number | null;
	kpa_ch3: number | null;
	resistance_ch1: number | null;
	resistance_ch2: number | null;
	resistance_ch3: number | null;
}

/**
 * One tree with a valid reading, shown as a card on /irrigation-planning.
 * Channels 1 to 3 are the depths 30, 60 and 90 cm; all values in kPa.
 */
export interface IrrigationPlanningTree {
	treeId: string;
	treeNumber: string | null;
	site: string | null;
	kpaCh1: number | null;
	kpaCh2: number | null;
	kpaCh3: number | null;
	measuredAt: string | null;
	target30cm: number | null;
	target60cm: number | null;
	target90cm: number | null;
}

/** One active irrigation area, shown as an accordion entry. */
export interface IrrigationPlanningArea {
	areaId: string;
	areaName: string | null;
	/** All non-archived trees of the area, with or without a sensor. */
	treeCount: number;
	treesWithReadings: IrrigationPlanningTree[];
}

/**
 * Maps a tree row and its latest reading, together with the tree's targets,
 * to the shape shown on the planning page.
 */
export function mapIrrigationPlanningTree(
	tree: IrrigationPlanningTreeRow,
	reading: IrrigationPlanningReadingRow & TreeWithTargetValues,
): IrrigationPlanningTree {
	return {
		treeId: tree.id,
		treeNumber: tree.tree_number,
		site: tree.site,
		kpaCh1: reading.kpa_ch1,
		kpaCh2: reading.kpa_ch2,
		kpaCh3: reading.kpa_ch3,
		measuredAt: reading.measured_at,
		target30cm: reading.target_30cm,
		target60cm: reading.target_60cm,
		target90cm: reading.target_90cm,
	};
}
