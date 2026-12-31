import { HelpHint } from '@/components/ui/help-hint';
import { fetchIrrigationPlanningAreas } from './action';
import { IrrigationAreaList } from './components/irrigation-area-list';

/**
 * Page /irrigation-planning. Server component: loads the active irrigation
 * areas with the latest readings and targets of their trees while rendering.
 * Errors are shown by error.tsx next to this file.
 */
export default async function IrrigationPlanningPage() {
	const areas = await fetchIrrigationPlanningAreas();

	return (
		<div className="space-y-6 p-4">
			<div className="space-y-2">
				<h1 className="text-2xl font-bold text-green-900 sm:text-3xl">
					Bewässerungsplanung
				</h1>
				<div className="flex items-center gap-2 text-sm text-muted-foreground sm:text-base">
					<span>
						Öffnen Sie einen Bewässerungsbereich, um die aktuellen Messwerte
						seiner Bäume mit den Sollwerten zu vergleichen.
					</span>
					<HelpHint label="Ist-Soll-Vergleich" side="bottom">
						Je Baum wird die letzte Messung des Sensors in 30, 60 und 90 cm
						Tiefe dem maximalen Sollwert gegenübergestellt; die Farben
						entsprechen denen der Live-Karte. Bäume ohne Sensor oder ohne
						gültige Messwerte zählen zu den Bäumen des Bereichs, erscheinen aber
						nicht in der Liste.
					</HelpHint>
				</div>
			</div>

			{areas.length === 0 ? (
				<p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
					Es gibt keine aktiven Bewässerungsbereiche.
				</p>
			) : (
				<IrrigationAreaList areas={areas} />
			)}
		</div>
	);
}
