import { z } from 'zod';

const target = z
	.number({ invalid_type_error: 'Bitte eine Zahl eingeben.' })
	.finite('Bitte eine gültige Zahl eingeben.')
	.nonnegative('Der Wert darf nicht negativ sein.')
	.nullable();

/** A site override replaces the entire age strategy, including all three depths. */
export const adminStrategySchema = z
	.object({
		site: z.string().min(1).nullable(),
		is_active: z.boolean(),
		tree_site_age: z
			.number({ invalid_type_error: 'Bitte das Standalter eingeben.' })
			.int('Bitte ganze Jahre eingeben.')
			.nonnegative('Das Standalter darf nicht negativ sein.')
			.max(2_147_483_647, 'Das Standalter ist zu groß.')
			.nullable(),
		target_max_30cm: target,
		target_max_60cm: target,
		target_max_90cm: target,
		irrigation_litres: target,
	})
	.superRefine((values, context) => {
		if ((values.site === null) === (values.tree_site_age === null)) {
			context.addIssue({
				code: 'custom',
				path: ['tree_site_age'],
				message: 'Bitte ein Standalter eingeben.',
			});
		}
		if (!values.site || !values.is_active) return;
		for (const field of [
			'target_max_30cm',
			'target_max_60cm',
			'target_max_90cm',
		] as const) {
			if (values[field] === null) {
				context.addIssue({
					code: 'custom',
					path: [field],
					message: 'Für die Objektstrategie ist ein Sollwert erforderlich.',
				});
			}
		}
	});
