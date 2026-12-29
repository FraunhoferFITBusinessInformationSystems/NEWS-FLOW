import { getAllTrees } from './action';
import { TreesClient } from './client';

/** Tree register and irrigation area assignments for administrators. */
export default async function TreesPage() {
	const data = await getAllTrees();
	return (
		<div className="space-y-4">
			<h1 className="text-2xl font-bold">Baumdatenpflege</h1>
			<TreesClient {...data} />
		</div>
	);
}
