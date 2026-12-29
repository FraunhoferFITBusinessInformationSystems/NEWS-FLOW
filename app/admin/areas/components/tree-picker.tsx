import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import type { AdminAreaData, AreaTree } from '@/lib/types/admin-area';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import { areaLabel, treeCountLabel } from '../labels';

interface TreePickerProps extends AdminAreaData {
	areaId?: string;
	initialIds: string[];
	onApply: (ids: string[]) => void;
	onCancel: () => void;
}

/** Selects unassigned trees or moves trees from other areas, individually or by site. */
export function TreePicker({
	areas,
	areaId,
	trees,
	initialIds,
	onApply,
	onCancel,
}: TreePickerProps) {
	const [search, setSearch] = useState('');
	const [selected, setSelected] = useState(() => new Set(initialIds));
	const [expanded, setExpanded] = useState(new Set<string>());
	const labels = new Map(areas.map((area) => [area.id, areaLabel(area)]));

	function currentArea(tree: AreaTree) {
		return tree.irrigation_area_id
			? labels.get(tree.irrigation_area_id)
			: 'Ohne Gebiet';
	}

	const query = search.trim().toLocaleLowerCase('de');
	const visible = query
		? trees.filter((tree) =>
				[tree.site, tree.tree_number, currentArea(tree)]
					.join(' ')
					.toLocaleLowerCase('de')
					.includes(query),
			)
		: trees;
	const groups = Map.groupBy(visible, (tree) => tree.site?.trim() || '');
	const moveCount = trees.filter(
		(tree) => selected.has(tree.id) && tree.irrigation_area_id,
	).length;

	function toggleSite(site: string) {
		const next = new Set(expanded);
		if (next.has(site)) next.delete(site);
		else next.add(site);
		setExpanded(next);
	}

	function selectionBox(items: AreaTree[], label: string) {
		const selectable = items.filter(
			(tree) => tree.irrigation_area_id !== areaId,
		);
		const checked =
			items.length > 0 && selectable.every((tree) => selected.has(tree.id));
		const partial =
			!checked &&
			(items.length > selectable.length ||
				selectable.some((tree) => selected.has(tree.id)));
		return (
			<input
				type="checkbox"
				className="size-4 accent-primary"
				aria-label={label}
				checked={checked}
				disabled={!selectable.length}
				ref={(input) => {
					if (input) input.indeterminate = partial;
				}}
				onChange={(event) => {
					const next = new Set(selected);
					for (const tree of selectable) {
						if (event.target.checked) next.add(tree.id);
						else next.delete(tree.id);
					}
					setSelected(next);
				}}
			/>
		);
	}

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onCancel();
			}}
		>
			<DialogContent className="flex max-h-[90vh] max-w-4xl flex-col">
				<DialogHeader>
					<DialogTitle>Bäume auswählen</DialogTitle>
					<DialogDescription>
						Klappen Sie ein Objekt auf oder wählen Sie alle angezeigten Bäume
						des Objekts aus. Erst beim Speichern werden die Bäume dem Gebiet
						zugeordnet.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-2">
					<Label htmlFor="tree-search">Bäume suchen</Label>
					<Input
						type="search"
						id="tree-search"
						placeholder="Objekt, Baum-Nr. oder Gebiet"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
					/>
				</div>
				<div className="overflow-auto rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-12">
									{selectionBox(visible, 'Angezeigte Bäume auswählen')}
								</TableHead>
								<TableHead>Objekt</TableHead>
								<TableHead>Baum-Nr.</TableHead>
								<TableHead>Aktuelles Gebiet</TableHead>
								<TableHead>Sensoren</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{!visible.length && (
								<TableRow>
									<TableCell colSpan={5}>Keine Bäume gefunden.</TableCell>
								</TableRow>
							)}
							{Array.from(groups, ([site, items]) => {
								const label = site || 'Ohne Objekt';
								const open = !!query || expanded.has(site);
								const Chevron = open ? ChevronDown : ChevronRight;
								return (
									<Fragment key={site}>
										<TableRow className="bg-muted/50">
											<TableCell>
												{selectionBox(items, `${label} auswählen`)}
											</TableCell>
											<TableCell colSpan={4} className="py-2">
												<button
													type="button"
													className="flex w-full items-center gap-2 text-left font-medium"
													aria-expanded={open}
													disabled={!!query}
													onClick={() => toggleSite(site)}
												>
													<Chevron aria-hidden className="size-4" />
													{label} · {treeCountLabel(items.length)}
												</button>
											</TableCell>
										</TableRow>
										{open &&
											items.map((tree) => (
												<TableRow key={tree.id}>
													<TableCell>
														{selectionBox(
															[tree],
															`${label} ${tree.tree_number ?? tree.id} auswählen`,
														)}
													</TableCell>
													<TableCell>{label}</TableCell>
													<TableCell>{tree.tree_number || '–'}</TableCell>
													<TableCell>
														{tree.irrigation_area_id === areaId
															? 'Bereits in diesem Gebiet'
															: currentArea(tree)}
													</TableCell>
													<TableCell>{tree.sensors.length}</TableCell>
												</TableRow>
											))}
									</Fragment>
								);
							})}
						</TableBody>
					</Table>
				</div>
				{moveCount > 0 && (
					<output className="text-sm font-medium">
						Achtung: {treeCountLabel(moveCount)}{' '}
						{moveCount === 1 ? 'wird' : 'werden'} aus anderen Gebieten
						verschoben.
					</output>
				)}
				<DialogFooter className="gap-2">
					<Button type="button" variant="outline" onClick={onCancel}>
						Abbrechen
					</Button>
					<Button
						type="button"
						disabled={!selected.size && !initialIds.length}
						onClick={() => onApply([...selected])}
					>
						{treeCountLabel(selected.size)} übernehmen
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
