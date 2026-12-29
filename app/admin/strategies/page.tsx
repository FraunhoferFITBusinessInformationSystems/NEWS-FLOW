import { getAllStrategies } from './action';
import { StrategiesClient } from './client';

/** Administration of site overrides and age-based defaults. */
export default async function StrategiesPage() {
	const strategies = await getAllStrategies();

	return (
		<div className="space-y-4">
			<h1 className="text-2xl font-bold">Bewässerungsstrategien</h1>
			<p className="text-sm text-muted-foreground">
				Eine aktive Objektstrategie gilt für alle Bäume des Objekts. Andernfalls
				gelten die Sollwerte des jeweiligen Standalters.
			</p>
			<StrategiesClient {...strategies} />
		</div>
	);
}
