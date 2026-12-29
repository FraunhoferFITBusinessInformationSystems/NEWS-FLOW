import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import type { AdminArea, AreaTree } from '@/lib/types/admin-area';
import { ChevronDown, ChevronRight, Pencil } from 'lucide-react';
import { areaLabel, treeCountLabel } from '../labels';

interface AreaRowProps {
	area: AdminArea;
	trees: AreaTree[];
	expanded: boolean;
	disabled: boolean;
	onToggle: () => void;
	onEdit: () => void;
}

const dateTime = new Intl.DateTimeFormat('de-DE', {
	dateStyle: 'medium',
	timeStyle: 'short',
});

function AreaTrees({ trees }: { trees: AreaTree[] }) {
	if (!trees.length) {
		return (
			<p className="px-4 pb-3 text-sm text-muted-foreground">
				Keine aktiven Bäume zugeordnet.
			</p>
		);
	}
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Objekt</TableHead>
					<TableHead>Baum-Nr.</TableHead>
					<TableHead>Sensoren</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{trees.map((tree) => (
					<TableRow key={tree.id}>
						<TableCell>{tree.site || '–'}</TableCell>
						<TableCell>{tree.tree_number || '–'}</TableCell>
						<TableCell>
							{tree.sensors.length === 0 && 'Kein Sensor'}
							{tree.sensors.map((sensor) => (
								<p key={sensor.id}>
									{sensor.name || sensor.id} ·{' '}
									{sensor.is_active ? 'aktiv' : 'inaktiv'} · zuletzt{' '}
									{sensor.recently_seen_at
										? dateTime.format(new Date(sensor.recently_seen_at))
										: '–'}
								</p>
							))}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

/** Expandable area summary with linked trees and sensor activity. */
export function AreaRow({
	area,
	trees,
	expanded,
	disabled,
	onToggle,
	onEdit,
}: AreaRowProps) {
	const sensorCount = trees.reduce((sum, tree) => sum + tree.sensors.length, 0);
	const Chevron = expanded ? ChevronDown : ChevronRight;
	return (
		<div>
			<div className="flex flex-wrap items-center gap-3 px-4 py-3">
				<button
					type="button"
					className="flex w-full items-center gap-2 text-left sm:flex-1"
					aria-expanded={expanded}
					onClick={onToggle}
				>
					<Chevron
						aria-hidden
						className="size-4 shrink-0 text-muted-foreground"
					/>
					<span className="break-words">
						<span className="block font-medium">
							{area.area_name || 'Ohne Namen'}
						</span>
						<span className="block text-sm text-muted-foreground">
							{treeCountLabel(trees.length)} ·{' '}
							{sensorCount === 1 ? '1 Sensor' : `${sensorCount} Sensoren`}
							{area.description && ` · ${area.description}`}
						</span>
					</span>
				</button>
				<Badge variant={area.is_active ? 'default' : 'secondary'}>
					{area.is_active ? 'Aktiv' : 'Inaktiv'}
				</Badge>
				<Button
					size="sm"
					variant="outline"
					disabled={disabled}
					onClick={onEdit}
					aria-label={`Gebiet ${areaLabel(area)} bearbeiten`}
				>
					<Pencil aria-hidden /> Bearbeiten
				</Button>
			</div>
			{expanded && <AreaTrees trees={trees} />}
		</div>
	);
}
