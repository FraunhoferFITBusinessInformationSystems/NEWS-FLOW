import type { AdminArea } from '@/lib/types/admin-area';

/** Distinguishes identically named areas in different sections. */
export function areaLabel(area: AdminArea): string {
	const name = area.area_name || 'Ohne Namen';
	return area.section && area.section !== name
		? `${area.section} / ${name}`
		: name;
}

/** German count label used in the overview, picker and warnings. */
export function treeCountLabel(count: number): string {
	return count === 1 ? '1 Baum' : `${count} Bäume`;
}
