import { getAllIrrigationAreas } from './action';
import { AreasClient } from './client';

/** Administration of irrigation areas, sections and tree assignments. */
export default async function AreasPage() {
	const data = await getAllIrrigationAreas();
	return (
		<div className="space-y-4">
			<h1 className="text-2xl font-bold">Bewässerungsbereiche</h1>
			<AreasClient {...data} />
		</div>
	);
}
