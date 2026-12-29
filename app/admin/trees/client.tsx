'use client';

import { CsvImport } from '@/components/features/admin/csv-import';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AdminTree, TreeArea } from '@/lib/types/admin-tree';
import type { ColumnDef } from '@tanstack/react-table';
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArchiveDialog } from './components/archive-dialog';
import { TreeDialog } from './components/tree-dialog';

function treeColumn(
	key:
		| 'site'
		| 'treeNumber'
		| 'district'
		| 'typeSpecies'
		| 'plantingYear'
		| 'areaLabel',
	title: string,
): ColumnDef<AdminTree> {
	return {
		id: key,
		accessorFn: (tree) => String(tree[key] || '–'),
		header: ({ column }) => (
			<DataTableColumnHeader column={column} title={title} isFilterable />
		),
		filterFn: (row, id, values: string[]) => values.includes(row.getValue(id)),
	};
}

function treeColumns(
	onEdit: (tree: AdminTree) => void,
	onArchive: (tree: AdminTree) => void,
): ColumnDef<AdminTree>[] {
	return [
		{
			id: 'actions',
			header: 'Aktionen',
			cell: ({ row }) => {
				const tree = row.original;
				const label = `${tree.site} ${tree.treeNumber}`;
				const action = tree.isArchived ? 'Wiederherstellen' : 'Archivieren';
				return (
					<div className="flex gap-2">
						<Button
							size="sm"
							variant="outline"
							title="Bearbeiten"
							aria-label={`${label} bearbeiten`}
							onClick={() => onEdit(tree)}
						>
							<Pencil aria-hidden />
						</Button>
						<Button
							size="sm"
							variant="outline"
							title={action}
							aria-label={`${action}: ${label}`}
							onClick={() => onArchive(tree)}
						>
							{tree.isArchived ? (
								<ArchiveRestore aria-hidden />
							) : (
								<Archive aria-hidden />
							)}
						</Button>
					</div>
				);
			},
		},
		treeColumn('site', 'Objekt'),
		treeColumn('treeNumber', 'Baum-Nr.'),
		treeColumn('district', 'Bezirk'),
		treeColumn('typeSpecies', 'Gattung/Art'),
		treeColumn('plantingYear', 'Pflanzjahr'),
		treeColumn('areaLabel', 'Bewässerungsgebiet'),
		{
			id: 'status',
			header: 'Status',
			accessorFn: (tree) => (tree.isArchived ? 'Archiviert' : 'Aktiv'),
			cell: ({ row, getValue }) => (
				<Badge variant={row.original.isArchived ? 'secondary' : 'default'}>
					{getValue<string>()}
				</Badge>
			),
		},
	];
}

interface TreesClientProps {
	trees: AdminTree[];
	areas: TreeArea[];
}

/** Filter the searchable tree register and open dialogs only for the selected row. */
export function TreesClient({ trees, areas }: TreesClientProps) {
	const [tab, setTab] = useState('active');
	const [editing, setEditing] = useState<AdminTree | 'new' | null>(null);
	const [archiving, setArchiving] = useState<AdminTree | null>(null);
	const columns = useMemo(() => treeColumns(setEditing, setArchiving), []);
	const areasById = useMemo(
		() => new Map(areas.map((area) => [area.id, area])),
		[areas],
	);
	const rows = useMemo(
		() =>
			tab === 'all'
				? trees
				: trees.filter((tree) => tree.isArchived === (tab === 'archived')),
		[trees, tab],
	);

	return (
		<Tabs value={tab} onValueChange={setTab} className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<TabsList aria-label="Baumstatus">
					<TabsTrigger value="active">Aktiv</TabsTrigger>
					<TabsTrigger value="archived">Archiviert</TabsTrigger>
					<TabsTrigger value="all">Alle</TabsTrigger>
				</TabsList>
				<div className="flex flex-wrap gap-2">
					<CsvImport kind="trees" />
					<Button onClick={() => setEditing('new')}>
						<Plus aria-hidden />
						Baum hinzufügen
					</Button>
				</div>
			</div>
			<TabsContent value={tab}>
				<DataTable
					columns={columns}
					data={rows}
					csvExportFilename="baeume.csv"
					csvExportRowMapper={(tree) => {
						const area = areasById.get(tree.irrigationAreaId ?? '');
						return {
							Objekt: tree.site,
							'Baum-Nr.': tree.treeNumber,
							Bezirk: tree.district,
							'Gattung/Art': tree.typeSpecies,
							Pflanzjahr: tree.plantingYear,
							Rechtswert: tree.easting,
							Hochwert: tree.northing,
							Bereich: area?.section ?? '',
							Gebiet: area?.name ?? '',
						};
					}}
				/>
			</TabsContent>
			{editing && (
				<TreeDialog
					tree={editing === 'new' ? null : editing}
					areas={areas}
					onClose={() => setEditing(null)}
				/>
			)}
			{archiving && (
				<ArchiveDialog tree={archiving} onClose={() => setArchiving(null)} />
			)}
		</Tabs>
	);
}
