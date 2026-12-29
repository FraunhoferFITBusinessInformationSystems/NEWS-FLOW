'use server';

import { readPages } from '@/lib/supabase/read-pages';
import { requireAdmin } from '@/lib/supabase/require-admin';
import type {
	AdminStrategy,
	StrategyRegister,
} from '@/lib/types/admin-strategy';
import { adminStrategySchema } from '@/lib/validations/admin-strategy';
import type { PostgrestError } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';

/** Include sites using age defaults, even if no overrides have been saved. */
export async function getAllStrategies(): Promise<StrategyRegister> {
	const { supabase } = await requireAdmin();
	try {
		const [ages, sites] = await Promise.all([
			readPages((from, to) =>
				supabase
					.from('irrigation_targets_by_age')
					.select('*')
					.order('tree_site_age')
					.range(from, to),
			),
			readPages((from, to) =>
				supabase
					.from('v_irrigation_strategy_sites')
					.select('*')
					.order('site')
					.range(from, to),
			),
		]);
		console.log('getAllStrategies erfolgreich');
		return {
			ages: ages.map((row) => ({ ...row, site: null, is_active: false })),
			sites: sites.map((row) => ({
				...row,
				tree_site_age: null,
				is_active: row.is_active ?? false,
			})),
		};
	} catch (error) {
		console.error(
			`Fehler in getAllStrategies: ${error instanceof Error ? error.message : String(error)}`,
		);
		throw error;
	}
}

/** Switching back to age-based targets leaves the saved site values intact. */
export async function saveStrategy(
	values: AdminStrategy,
	originalAge?: number | null,
) {
	const { supabase } = await requireAdmin();
	const result = adminStrategySchema.safeParse(values);
	if (!result.success) {
		return { error: 'Bitte überprüfen Sie die Eingaben.' };
	}

	const {
		tree_site_age: age,
		site,
		is_active: useSite,
		...targets
	} = result.data;
	if (originalAge !== undefined && originalAge !== age) {
		return { error: 'Das Standalter kann nicht geändert werden.' };
	}

	let response: { error: PostgrestError | null };
	if (site !== null) {
		const table = supabase.from('irrigation_targets_by_site');
		if (useSite) {
			const { target_max_30cm, target_max_60cm, target_max_90cm } = targets;
			if (
				target_max_30cm === null ||
				target_max_60cm === null ||
				target_max_90cm === null
			) {
				return { error: 'Bitte alle drei Sollwerte angeben.' };
			}
			response = await table.upsert({
				site,
				is_active: true,
				target_max_30cm,
				target_max_60cm,
				target_max_90cm,
				irrigation_litres: targets.irrigation_litres,
			});
		} else {
			response = await table
				.update({ is_active: false })
				.eq('site', site)
				.select('site')
				.single();
		}
	} else if (age !== null) {
		const table = supabase.from('irrigation_targets_by_age');
		response =
			originalAge === undefined
				? await table.insert({ tree_site_age: age, ...targets })
				: await table
						.update(targets)
						.eq('tree_site_age', age)
						.select('tree_site_age')
						.single();
	} else {
		return { error: 'Bitte ein Standalter eingeben.' };
	}

	const { error } = response;
	if (error) {
		console.error(`Fehler in saveStrategy: ${error.message}`);
		return {
			error:
				error.code === '23505'
					? 'Für dieses Standalter gibt es bereits eine Strategie.'
					: 'Die Strategie konnte nicht gespeichert werden.',
		};
	}

	revalidatePath('/admin/strategies');
	revalidatePath('/overview');
	revalidatePath('/dashboard');
	return { error: null };
}
