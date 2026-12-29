import type { adminStrategySchema } from '@/lib/validations/admin-strategy';
import type { z } from 'zod';

/** Editable targets for one age or a named site, never both. */
export type AdminStrategy = z.infer<typeof adminStrategySchema>;

/** Separate lists for the two administration tabs. */
export interface StrategyRegister {
	ages: AdminStrategy[];
	sites: AdminStrategy[];
}
