'use server';

import { readPages } from '@/lib/supabase/read-pages';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/supabase';
import type { TreeWithTargetValues } from '@/lib/types/irrigation-targets';
import type { SupabaseClient } from '@supabase/supabase-js';

interface TargetKey {
	site?: string | null;
	tree_site_age?: number | null;
}

/** Return the site's active targets or the age defaults. Lookup failures yield nulls. */
export async function getTreeTargetValues(
	tree: TargetKey,
): Promise<TreeWithTargetValues> {
	const [targets] = await loadTargets([tree], 'getTreeTargetValues');
	return targets;
}

/** Enrich a batch without per-tree queries. Lookup failures leave trees visible. */
export async function getMultipleTreeTargetValues<T extends TargetKey>(
	trees: T[],
): Promise<(T & TreeWithTargetValues)[]> {
	const targets = await loadTargets(trees, 'getMultipleTreeTargetValues');
	return trees.map((tree, index) => ({ ...tree, ...targets[index] }));
}

async function loadTargets(
	trees: TargetKey[],
	caller: string,
): Promise<TreeWithTargetValues[]> {
	if (!trees.length) return [];
	const supabase: SupabaseClient<Database> = await createClient();
	const sites = [
		...new Set(
			trees.map((tree) => tree.site).filter((site): site is string => !!site),
		),
	];
	const ages = [
		...new Set(
			trees
				.map((tree) => tree.tree_site_age)
				.filter((age): age is number => age != null),
		),
	];

	try {
		const [siteRows, ageRows] = await Promise.all([
			sites.length
				? readPages((from, to) => {
						const query = supabase
							.from('irrigation_targets_by_site')
							.select('site,target_max_30cm,target_max_60cm,target_max_90cm')
							.eq('is_active', true)
							.order('site')
							.range(from, to);
						// A dashboard selection has one site. Avoid long lists of site names in map URLs.
						return sites.length === 1 ? query.eq('site', sites[0]) : query;
					})
				: [],
			ages.length
				? readPages((from, to) =>
						supabase
							.from('irrigation_targets_by_age')
							.select(
								'tree_site_age,target_max_30cm,target_max_60cm,target_max_90cm',
							)
							.in('tree_site_age', ages)
							.order('tree_site_age')
							.range(from, to),
					)
				: [],
		]);
		const bySite = new Map(siteRows.map((row) => [row.site, row]));
		const byAge = new Map(ageRows.map((row) => [row.tree_site_age, row]));
		console.log(`${caller} erfolgreich`);
		return trees.map(({ site, tree_site_age: age }) => {
			const target =
				(site ? bySite.get(site) : undefined) ??
				(age != null ? byAge.get(age) : undefined);
			return {
				target_30cm: target?.target_max_30cm ?? null,
				target_60cm: target?.target_max_60cm ?? null,
				target_90cm: target?.target_max_90cm ?? null,
			};
		});
	} catch (error) {
		// A failed site query is not evidence that an age default should be used.
		console.error(
			`Fehler in ${caller}: ${error instanceof Error ? error.message : String(error)}`,
		);
		return trees.map(() => ({
			target_30cm: null,
			target_60cm: null,
			target_90cm: null,
		}));
	}
}
