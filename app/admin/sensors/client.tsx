'use client';

import { CsvImport } from '@/components/features/admin/csv-import';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
	type AdminSensor,
	type AdminSensorTree,
	matchStatusLabels,
} from '@/lib/types/admin-sensor';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SensorDialog } from './components/sensor-dialog';

const warningLabels = {
	missing: 'Keine Messwerte',
	invalid: 'Keine gültigen Messwerte',
	stale: 'Letzte Messung älter als 7 Tage',
};

const dateTime = new Intl.DateTimeFormat('de-DE', {
	dateStyle: 'medium',
	timeStyle: 'short',
});

function timestampColumn(
	key:
		| 'createdAt'
		| 'firstSeenAt'
		| 'recentlySeenAt'
		| 'firstReadingAt'
		| 'lastReadingAt'
		| 'matchedAt',
	title: string,
): ColumnDef<AdminSensor> {
	return {
		accessorKey: key,
		header: ({ column }) => (
			<DataTableColumnHeader column={column} title={title} />
		),
		cell: ({ row }) => {
			const value = row.original[key];
			return value ? (
				<time dateTime={value}>{dateTime.format(new Date(value))}</time>
			) : (
				'–'
			);
		},
	};
}

function sensorColumns(
	onEdit: (sensor: AdminSensor) => void,
): ColumnDef<AdminSensor>[] {
	return [
		{
			id: 'edit',
			header: 'Bearbeiten',
			cell: ({ row }) => (
				<Button
					size="sm"
					variant="outline"
					aria-label={`Sensor ${row.original.id} bearbeiten`}
					onClick={() => onEdit(row.original)}
				>
					<Pencil aria-hidden />
				</Button>
			),
		},
		{
			accessorKey: 'id',
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Sensor-ID" />
			),
		},
		{
			accessorKey: 'name',
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Bezeichnung" />
			),
			cell: ({ row }) => row.original.name || '–',
		},
		{
			id: 'status',
			accessorFn: (sensor) =>
				sensor.warning ? 'Warnung' : sensor.isActive ? 'Aktiv' : 'Inaktiv',
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Status" isFilterable />
			),
			filterFn: (row, id, values: string[]) =>
				values.includes(row.getValue(id)),
			cell: ({ row }) => {
				const { isActive, warning } = row.original;
				return (
					<div className="flex items-center gap-2">
						<Badge variant={isActive ? 'default' : 'secondary'}>
							{isActive ? 'Aktiv' : 'Inaktiv'}
						</Badge>
						{warning && (
							<span className="flex items-center gap-1 text-xs">
								<TriangleAlert className="size-4" aria-label="Warnung" />
								{warningLabels[warning]}
							</span>
						)}
					</div>
				);
			},
		},
		{
			id: 'matchStatus',
			accessorFn: (sensor) => matchStatusLabels[sensor.matchStatus],
			header: ({ column }) => (
				<DataTableColumnHeader
					column={column}
					title="Zuordnungsstatus"
					isFilterable
				/>
			),
			filterFn: (row, id, values: string[]) =>
				values.includes(row.getValue(id)),
		},
		{
			accessorKey: 'treeLabel',
			header: ({ column }) => (
				<DataTableColumnHeader
					column={column}
					title="Objekt – Baum"
					isFilterable
				/>
			),
			filterFn: (row, id, values: string[]) =>
				values.includes(row.getValue(id)),
		},
		timestampColumn('lastReadingAt', 'Letzte Messung'),
		timestampColumn('firstReadingAt', 'Erste Messung'),
		timestampColumn('createdAt', 'Hinzugefügt am'),
		timestampColumn('firstSeenAt', 'Erstmals gesehen'),
		timestampColumn('recentlySeenAt', 'Zuletzt gesehen'),
		{
			accessorKey: 'notes',
			header: 'Notizen',
			cell: ({ row }) => (
				<span className="block max-w-xs truncate" title={row.original.notes}>
					{row.original.notes || '–'}
				</span>
			),
		},
		{
			accessorKey: 'matchedBy',
			header: 'Zuordnung bearbeitet von',
			cell: ({ row }) => row.original.matchedBy || '–',
		},
		timestampColumn('matchedAt', 'Zuordnung bearbeitet am'),
	];
}

interface SensorsClientProps {
	sensors: AdminSensor[];
	trees: AdminSensorTree[];
}

/** Filter the searchable register and mount one editor for the selected sensor. */
export function SensorsClient({ sensors, trees }: SensorsClientProps) {
	const [tab, setTab] = useState('all');
	const [editing, setEditing] = useState<AdminSensor | 'new' | null>(null);
	const columns = useMemo(() => sensorColumns(setEditing), []);
	const treesById = useMemo(
		() => new Map(trees.map((tree) => [tree.id, tree])),
		[trees],
	);
	const rows = useMemo(
		() =>
			tab === 'all'
				? sensors
				: sensors.filter((sensor) => sensor.isActive === (tab === 'active')),
		[sensors, tab],
	);

	return (
		<Tabs value={tab} onValueChange={setTab} className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<TabsList aria-label="Sensorstatus">
					<TabsTrigger value="all">Alle</TabsTrigger>
					<TabsTrigger value="active">Aktiv</TabsTrigger>
					<TabsTrigger value="inactive">Inaktiv</TabsTrigger>
				</TabsList>
				<div className="flex flex-wrap gap-2">
					<CsvImport kind="sensors" />
					<Button onClick={() => setEditing('new')}>
						<Plus aria-hidden />
						Sensor hinzufügen
					</Button>
				</div>
			</div>
			<TabsContent value={tab}>
				<DataTable
					columns={columns}
					data={rows}
					csvExportFilename="sensoren.csv"
					csvExportRowMapper={(sensor) => {
						const tree = treesById.get(sensor.treeId ?? '');
						return {
							'Sensor-ID': sensor.id,
							Bezeichnung: sensor.name,
							Aktiv: sensor.isActive ? 'ja' : 'nein',
							Objekt: tree?.site ?? '',
							'Baum-Nr.': tree?.treeNumber ?? '',
							Notizen: sensor.notes,
						};
					}}
				/>
			</TabsContent>
			{editing && (
				<SensorDialog
					sensor={editing === 'new' ? null : editing}
					trees={trees}
					onClose={() => setEditing(null)}
				/>
			)}
		</Tabs>
	);
}
