'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
	AdminStrategy,
	StrategyRegister,
} from '@/lib/types/admin-strategy';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { StrategyDialog } from './components/strategy-dialog';
import { strategyFields } from './fields';

const numberFormat = new Intl.NumberFormat('de-DE', {
	maximumSignificantDigits: 17,
});
const targetFields = strategyFields.filter(
	(field) => field.name !== 'tree_site_age',
);

/** Each site displays its effective mode, never inactive override values. */
export function StrategiesClient({ ages, sites }: StrategyRegister) {
	const [tab, setTab] = useState('ages');
	const [search, setSearch] = useState('');
	const [editing, setEditing] = useState<AdminStrategy | 'new' | null>(null);
	const bySite = tab === 'sites';
	const query = search.trim().toLocaleLowerCase('de');
	const rows = bySite
		? sites.filter((row) => row.site?.toLocaleLowerCase('de').includes(query))
		: ages;

	return (
		<Tabs value={tab} onValueChange={setTab} className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<TabsList aria-label="Strategien verwalten">
					<TabsTrigger value="ages">Standalter</TabsTrigger>
					<TabsTrigger value="sites">Objekt</TabsTrigger>
				</TabsList>
				{bySite ? (
					<Input
						type="search"
						className="max-w-sm"
						aria-label="Objekt suchen"
						placeholder="Objekt suchen"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
					/>
				) : (
					<Button onClick={() => setEditing('new')}>
						<Plus aria-hidden /> Strategie hinzufügen
					</Button>
				)}
			</div>
			<TabsContent value={tab} className="rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead scope="col">
								{bySite ? 'Objekt' : 'Standalter (Jahre)'}
							</TableHead>
							{bySite && <TableHead scope="col">Gültige Strategie</TableHead>}
							{targetFields.map(({ name, label }) => (
								<TableHead key={name} scope="col">
									{label}
								</TableHead>
							))}
							<TableHead scope="col" className="text-right">
								Aktionen
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{!rows.length && (
							<TableRow>
								<TableCell
									className="text-center text-muted-foreground"
									colSpan={bySite ? 7 : 6}
								>
									{bySite
										? 'Keine passenden Objekte im aktiven Baumbestand.'
										: 'Noch keine Altersstrategien vorhanden.'}
								</TableCell>
							</TableRow>
						)}
						{rows.map((row) => (
							<TableRow key={row.site ?? row.tree_site_age}>
								<TableCell>{row.site ?? row.tree_site_age}</TableCell>
								{bySite && (
									<TableCell>
										<Badge variant={row.is_active ? 'default' : 'secondary'}>
											{row.is_active ? 'Objektstrategie' : 'Standalter'}
										</Badge>
									</TableCell>
								)}
								{targetFields.map(({ name }) => {
									const value = row[name];
									return (
										<TableCell key={name}>
											{value === null || (bySite && !row.is_active)
												? '–'
												: numberFormat.format(value)}
										</TableCell>
									);
								})}
								<TableCell className="text-right">
									<Button
										variant="outline"
										size="sm"
										onClick={() => setEditing(row)}
										aria-label={`Strategie für ${row.site ?? `Standalter ${row.tree_site_age}`} bearbeiten`}
									>
										<Pencil aria-hidden /> Bearbeiten
									</Button>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TabsContent>
			{editing && (
				<StrategyDialog
					strategy={editing === 'new' ? undefined : editing}
					onClose={() => setEditing(null)}
				/>
			)}
		</Tabs>
	);
}
