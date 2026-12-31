import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';
import type { IrrigationPlanningArea } from '@/lib/types/irrigation-planning';
import { TreeComparisonCard } from './tree-comparison-card';

interface IrrigationAreaListProps {
	areas: IrrigationPlanningArea[];
}

function formatCount(count: number, singular: string, plural: string): string {
	return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Expandable list of the active irrigation areas. Several areas can be open
 * at once; each shows a card per tree with a valid reading.
 */
export function IrrigationAreaList({ areas }: IrrigationAreaListProps) {
	return (
		<Accordion type="multiple" className="rounded-xl border bg-card px-4">
			{areas.map((area) => (
				<AccordionItem
					key={area.areaId}
					value={area.areaId}
					className="last:border-b-0"
				>
					<AccordionTrigger className="text-base">
						<span className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
							<span className="font-semibold text-green-900">
								{area.areaName ?? 'Unbenannter Bereich'}
							</span>
							<span className="text-xs font-normal text-muted-foreground">
								{formatCount(area.treeCount, 'Baum', 'Bäume')} ·{' '}
								{formatCount(
									area.treesWithReadings.length,
									'Sensor',
									'Sensoren',
								)}
							</span>
						</span>
					</AccordionTrigger>
					<AccordionContent>
						{area.treesWithReadings.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								In diesem Bereich gibt es keine Bäume mit gültigen Messwerten.
							</p>
						) : (
							<ul className="grid gap-4 md:grid-cols-2">
								{area.treesWithReadings.map((tree) => (
									<li key={tree.treeId}>
										<TreeComparisonCard tree={tree} />
									</li>
								))}
							</ul>
						)}
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
}
