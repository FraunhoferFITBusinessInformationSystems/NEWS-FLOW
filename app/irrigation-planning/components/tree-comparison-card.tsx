import { DepthComparisonTable } from '@/components/data-display/depth-comparison-table';
import {
	Card,
	CardAction,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import type { IrrigationPlanningTree } from '@/lib/types/irrigation-planning';
import { isSoilMeasurementStale } from '@/lib/utils/watering-need-category';
import { AlertTriangle, TreeDeciduous } from 'lucide-react';

interface TreeComparisonCardProps {
	tree: IrrigationPlanningTree;
}

function formatMeasuredAt(measuredAt: string | null): string {
	if (!measuredAt) return 'Unbekannt';
	return new Date(measuredAt).toLocaleDateString('de-DE', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
	});
}

/**
 * Card of one tree on /irrigation-planning: latest reading against the
 * targets per depth and the date of the reading. A reading older than two
 * days is flagged in the top right corner, so the card keeps its height.
 */
export function TreeComparisonCard({ tree }: TreeComparisonCardProps) {
	const isStale = isSoilMeasurementStale(tree.measuredAt);

	return (
		<Card className="gap-4">
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-green-900">
					<TreeDeciduous className="h-5 w-5 text-green-700" aria-hidden />
					{tree.site ?? 'Unbekanntes Objekt'} – Baum Nr.{' '}
					{tree.treeNumber ?? '–'}
				</CardTitle>
				{isStale && (
					<CardAction className="flex items-center gap-1 text-xs font-semibold text-red-600">
						<AlertTriangle className="h-4 w-4" aria-hidden />
						Sensordaten älter als 2 Tage
					</CardAction>
				)}
			</CardHeader>
			<CardContent className="space-y-3">
				<div className="overflow-x-auto text-sm">
					<DepthComparisonTable
						rows={[
							{ depthCm: 30, current: tree.kpaCh1, target: tree.target30cm },
							{ depthCm: 60, current: tree.kpaCh2, target: tree.target60cm },
							{ depthCm: 90, current: tree.kpaCh3, target: tree.target90cm },
						]}
					/>
				</div>
				<p className="text-xs text-muted-foreground">
					Letztes Update: {formatMeasuredAt(tree.measuredAt)}
				</p>
			</CardContent>
		</Card>
	);
}
