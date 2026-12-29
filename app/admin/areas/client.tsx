'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AdminArea, AdminAreaData } from '@/lib/types/admin-area';
import { Plus } from 'lucide-react';
import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { setSectionActive } from './action';
import { AreaDialog } from './components/area-dialog';
import { AreaRow } from './components/area-row';
import { DeactivationDialog } from './components/deactivation-dialog';
import { treeCountLabel } from './labels';

function sectionLabel(section: string) {
	return section ? `Bereich ${section}` : 'Ohne Bereich';
}

/** Filters the list locally while section actions always cover the whole section. */
export function AreasClient({ areas, trees }: AdminAreaData) {
	const [tab, setTab] = useState('active');
	const [search, setSearch] = useState('');
	const [expandedId, setExpandedId] = useState<string | null>(null);
	const [editor, setEditor] = useState<{ area: AdminArea | null } | null>(null);
	const [warning, setWarning] = useState<{
		section: string;
		treeCount: number;
	} | null>(null);
	const [pending, startTransition] = useTransition();

	const treesByArea = useMemo(
		() => Map.groupBy(trees, (tree) => tree.irrigation_area_id),
		[trees],
	);
	const sections = Map.groupBy(areas, (area) => area.section);
	const query = search.trim().toLocaleLowerCase('de');
	const visible = areas.filter(
		(area) =>
			(tab === 'all' || area.is_active === (tab === 'active')) &&
			`${area.section} ${area.area_name ?? ''}`
				.toLocaleLowerCase('de')
				.includes(query),
	);
	const groups = Map.groupBy(visible, (area) => area.section);

	function countTrees(items: AdminArea[]) {
		return items.reduce(
			(sum, area) => sum + (treesByArea.get(area.id)?.length ?? 0),
			0,
		);
	}
	const inactiveCount = countTrees(areas.filter((area) => !area.is_active));

	function changeSection(section: string, active: boolean) {
		startTransition(async () => {
			const { error } = await setSectionActive(section, active);
			if (error) {
				toast.error(error);
				return;
			}
			setWarning(null);
			toast.success(
				`„${sectionLabel(section)}“ ist jetzt ${active ? 'aktiv' : 'inaktiv'}.`,
			);
		});
	}

	return (
		<>
			{inactiveCount > 0 && (
				<output className="block rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
					Achtung: {treeCountLabel(inactiveCount)}{' '}
					{inactiveCount === 1 ? 'ist' : 'sind'} einem inaktiven
					Bewässerungsbereich zugeordnet.
				</output>
			)}
			<Tabs value={tab} onValueChange={setTab} className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<TabsList aria-label="Status">
						<TabsTrigger value="active">Aktiv</TabsTrigger>
						<TabsTrigger value="inactive">Inaktiv</TabsTrigger>
						<TabsTrigger value="all">Alle</TabsTrigger>
					</TabsList>
					<Button disabled={pending} onClick={() => setEditor({ area: null })}>
						<Plus aria-hidden /> Gebiet anlegen
					</Button>
				</div>
				<Label htmlFor="area-search" className="sr-only">
					Bereich oder Name suchen
				</Label>
				<Input
					id="area-search"
					className="max-w-sm"
					type="search"
					placeholder="Bereich oder Name suchen"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
				/>
				<TabsContent value={tab} className="space-y-4">
					{!visible.length && (
						<p className="rounded-md border p-4 text-center text-sm text-muted-foreground">
							{query
								? 'Kein Gebiet gefunden.'
								: 'Keine Bewässerungsbereiche in dieser Ansicht.'}
						</p>
					)}
					{Array.from(groups, ([section, items]) => {
						const all = sections.get(section) ?? [];
						const active = all.filter((area) => area.is_active);
						const treeCount = countTrees(active);
						return (
							<section key={section} className="divide-y rounded-md border">
								<div className="flex flex-wrap items-center gap-2 bg-muted/50 px-4 py-2">
									<h2 className="mr-auto text-sm font-semibold">
										{sectionLabel(section)} ·{' '}
										{items.length === 1
											? '1 Gebiet'
											: `${items.length} Gebiete`}
									</h2>
									{active.length < all.length && tab !== 'active' && (
										<Button
											variant="outline"
											size="sm"
											disabled={pending}
											onClick={() => changeSection(section, true)}
										>
											Aktiv setzen
										</Button>
									)}
									{active.length > 0 && tab !== 'inactive' && (
										<Button
											variant="outline"
											size="sm"
											disabled={pending}
											onClick={() =>
												treeCount
													? setWarning({ section, treeCount })
													: changeSection(section, false)
											}
										>
											Inaktiv setzen
										</Button>
									)}
								</div>
								{items.map((area) => (
									<AreaRow
										key={area.id}
										area={area}
										trees={treesByArea.get(area.id) ?? []}
										expanded={expandedId === area.id}
										onToggle={() =>
											setExpandedId(expandedId === area.id ? null : area.id)
										}
										disabled={pending}
										onEdit={() => setEditor({ area })}
									/>
								))}
							</section>
						);
					})}
				</TabsContent>
			</Tabs>
			{editor && (
				<AreaDialog
					area={editor.area}
					areas={areas}
					trees={trees}
					assignedCount={editor.area ? countTrees([editor.area]) : 0}
					onClose={() => setEditor(null)}
				/>
			)}
			{warning && (
				<DeactivationDialog
					label={sectionLabel(warning.section)}
					treeCount={warning.treeCount}
					pending={pending}
					onCancel={() => setWarning(null)}
					onConfirm={() => changeSection(warning.section, false)}
				/>
			)}
		</>
	);
}
