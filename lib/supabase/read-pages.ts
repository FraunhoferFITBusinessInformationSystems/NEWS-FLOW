/** Fetch a complete register across PostgREST pages. Order by a unique key. */
export async function readPages<T>(
	query: (
		from: number,
		to: number,
	) => PromiseLike<{
		data: T[] | null;
		error: { message: string } | null;
	}>,
): Promise<T[]> {
	const rows: T[] = [];
	const pageSize = 1000;
	while (true) {
		const { data, error } = await query(
			rows.length,
			rows.length + pageSize - 1,
		);
		if (error) throw new Error(error.message);
		if (!data?.length) return rows;
		rows.push(...data);
		if (data.length < pageSize) return rows;
	}
}
