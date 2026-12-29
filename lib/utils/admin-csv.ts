import type { ImportLookup, Register } from '@/lib/types/admin-csv';
import { csvColumns } from '@/lib/validations/admin-csv';
import { adminSensorSchema } from '@/lib/validations/admin-sensor';
import { adminTreeSchema } from '@/lib/validations/admin-tree';
import Papa from 'papaparse';

function pair(first: string | null, second: string | null) {
	return JSON.stringify([first, second]);
}

function decimal(value: string) {
	return /^-?\d+([.,]\d+)?$/.test(value)
		? Number(value.replace(',', '.'))
		: Number.NaN;
}

/** Validate the entire file before resolving a single write. Blank links retain existing assignments. */
export function prepareImport(
	kind: Register,
	text: string,
	lookup: ImportLookup,
) {
	const parsed = Papa.parse<string[]>(text, {
		skipEmptyLines: 'greedy',
		delimitersToGuess: [';', ','],
		transform: (value) => value.trim(),
	});
	const [header, ...lines] = parsed.data;
	if (parsed.errors.length || text.includes('\uFFFD') || text.includes('\0')) {
		return {
			error:
				'Ungültige CSV-Datei. Bitte UTF-8 und Komma oder Semikolon verwenden.',
		};
	}
	const columns = csvColumns[kind];
	if (
		header?.length !== columns.length ||
		columns.some((column) => !header.includes(column))
	) {
		return { error: `Erwartete Spalten: ${columns.join(', ')}` };
	}
	if (!lines.length || lines.length > 5000) {
		return { error: 'Die CSV-Datei muss 1 bis 5.000 Datensätze enthalten.' };
	}

	const trees = new Map(
		lookup.trees
			.filter((tree) => !tree.is_archived)
			.map((tree) => [pair(tree.site, tree.tree_number), tree]),
	);
	const treesById = new Map(lookup.trees.map((tree) => [tree.id, tree]));
	const archived = new Set(
		lookup.trees
			.filter((tree) => tree.is_archived)
			.map((tree) => pair(tree.site, tree.tree_number)),
	);
	const areas = new Map(
		lookup.areas.map((area) => [pair(area.section, area.area_name), area]),
	);
	const sensors = new Map(lookup.sensors.map((sensor) => [sensor.id, sensor]));
	const seen = new Set<string>();
	const indexes = columns.map((column) => header.indexOf(column));
	const rows = [];
	for (const [index, line] of lines.entries()) {
		const prefix = `Datensatz ${index + 1}: `;
		if (line.length !== header.length)
			return { error: `${prefix}Falsche Spaltenanzahl.` };
		const values = indexes.map((position) => line[position]);
		const key = kind === 'trees' ? pair(values[0], values[1]) : values[0];
		if (seen.has(key))
			return { error: `${prefix}Doppelter Eintrag in der Datei.` };
		seen.add(key);

		if (kind === 'trees') {
			const [
				site,
				treeNumber,
				district,
				typeSpecies,
				year,
				east,
				north,
				section,
				name,
			] = values;
			const existing = trees.get(key);
			if (!existing && archived.has(key)) {
				return {
					error: `${prefix}Baum ist archiviert. Bitte zuerst im Archiv prüfen.`,
				};
			}
			const area = section || name ? areas.get(pair(section, name)) : undefined;
			if (
				(section || name) &&
				(!area || (!area.is_active && area.id !== existing?.irrigation_area_id))
			) {
				return { error: `${prefix}Gebiet nicht gefunden oder inaktiv.` };
			}
			const result = adminTreeSchema.safeParse({
				site,
				treeNumber,
				district,
				typeSpecies,
				plantingYear: decimal(year),
				easting: decimal(east),
				northing: decimal(north),
				irrigationAreaId: area?.id ?? existing?.irrigation_area_id ?? null,
			});
			if (!result.success)
				return { error: prefix + result.error.issues[0].message };
			rows.push({
				kind,
				existingId: existing?.id,
				label: `${site} · ${treeNumber}`,
				values: result.data,
			});
		} else {
			const [id, name, active, site, treeNumber, notes] = values;
			const existing = sensors.get(id);
			if (!/^(ja|nein|true|false|1|0)$/i.test(active)) {
				return { error: `${prefix}Aktiv muss „ja“ oder „nein“ sein.` };
			}
			const tree =
				site || treeNumber
					? trees.get(pair(site, treeNumber))
					: existing?.tree_id
						? treesById.get(existing.tree_id)
						: null;
			if (
				(site || treeNumber || existing?.tree_id) &&
				(!tree?.site || !tree.tree_number || tree.is_archived)
			) {
				return {
					error: `${prefix}Kein aktiver Baum für Objekt und Baum-Nr. gefunden.`,
				};
			}
			const result = adminSensorSchema.safeParse({
				id,
				name: name || existing?.name || '',
				notes: notes || existing?.notes || '',
				isActive: /^(ja|true|1)$/i.test(active),
				matchStatus: tree
					? 'matched'
					: existing?.match_status === 'not_matchable'
						? 'not_matchable'
						: 'unmatched',
				treeId: tree?.id ?? null,
			});
			if (!result.success)
				return { error: prefix + result.error.issues[0].message };
			rows.push({
				kind,
				existingId: existing?.id,
				label: tree ? `${id} → ${tree.site} · ${tree.tree_number}` : id,
				values: result.data,
				sensorType: existing ? existing.sensor_type : 'soil_moisture',
				tree:
					tree?.site && tree.tree_number
						? { id: tree.id, site: tree.site, treeNumber: tree.tree_number }
						: null,
			});
		}
	}
	return { rows };
}
