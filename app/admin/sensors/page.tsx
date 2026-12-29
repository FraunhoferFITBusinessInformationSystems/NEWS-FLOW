import { getAllSensors } from './action';
import { SensorsClient } from './client';

/** Administration of soil moisture sensors and their tree assignments. */
export default async function SensorsPage() {
	const { sensors, trees } = await getAllSensors();
	return (
		<div className="space-y-4">
			<h1 className="text-2xl font-bold">Sensorverwaltung</h1>
			<SensorsClient sensors={sensors} trees={trees} />
		</div>
	);
}
