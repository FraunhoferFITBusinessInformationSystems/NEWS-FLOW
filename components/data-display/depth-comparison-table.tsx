import { getStatusColor } from '@/components/data-display/status-coloring';

/** Current and target soil water tension of one depth, both in kPa. */
export interface DepthComparisonRow {
	depthCm: number;
	current: number | null | undefined;
	target: number | null | undefined;
}

interface DepthComparisonTableProps {
	rows: DepthComparisonRow[];
}

/**
 * Table of current against maximum target value per depth. Each row is
 * coloured by getStatusColor; the colours are explained on the help page
 * (/hilfe). Used by the dashboard and the irrigation planning.
 */
export function DepthComparisonTable({ rows }: DepthComparisonTableProps) {
	return (
		<table className="min-w-full table-auto border-collapse">
			<thead>
				<tr className="text-left text-gray-600">
					<th className="px-4 py-2">Tiefe</th>
					<th className="px-4 py-2">Ist-Wert (kPa)</th>
					<th className="px-4 py-2">max. Soll-Wert (kPa)</th>
				</tr>
			</thead>
			<tbody>
				{rows.map(({ depthCm, current, target }, index) => {
					const bgColor = getStatusColor(current, target);
					const isFirst = index === 0;
					const isLast = index === rows.length - 1;
					return (
						<tr key={depthCm} className="text-white font-medium">
							<td
								className={`px-4 py-2 ${isFirst ? 'rounded-tl-xl' : ''} ${isLast ? 'rounded-bl-xl' : ''}`}
								style={{ backgroundColor: bgColor }}
							>
								{depthCm} cm
							</td>
							<td className="px-4 py-2" style={{ backgroundColor: bgColor }}>
								{current !== undefined && current !== null
									? `${current.toFixed(1)}`
									: 'n/a'}
							</td>
							<td
								className={`px-4 py-2 ${isFirst ? 'rounded-tr-xl' : ''} ${isLast ? 'rounded-br-xl' : ''}`}
								style={{ backgroundColor: bgColor }}
							>
								{target ? `${target}` : '–'}
							</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}
