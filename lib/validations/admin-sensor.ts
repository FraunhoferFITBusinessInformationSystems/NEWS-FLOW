import { z } from 'zod';

/** A tree is required exactly when the sensor is assigned. */
export const adminSensorSchema = z
	.object({
		id: z.string().trim().min(1, 'Bitte geben Sie eine Sensor-ID ein.'),
		name: z.string().trim(),
		isActive: z.boolean(),
		notes: z.string().trim().max(2000, 'Maximal 2000 Zeichen erlaubt.'),
		matchStatus: z.enum(['matched', 'unmatched', 'not_matchable']),
		treeId: z.string().uuid('Ungültige Baum-ID.').nullable(),
	})
	.refine(
		(values) => (values.matchStatus === 'matched') === (values.treeId !== null),
		{
			path: ['treeId'],
			message:
				'Bitte wählen Sie für die Zuordnung ein Objekt und einen Baum aus.',
		},
	);
