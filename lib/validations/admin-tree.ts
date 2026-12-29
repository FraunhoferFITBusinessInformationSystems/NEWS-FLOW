import { z } from 'zod';

const coordinate = z.number({
	invalid_type_error: 'Bitte eine gültige Koordinate eingeben.',
});

/** Tree editor and CSV import use the same UTM 32N bounds as the map. */
export const adminTreeSchema = z.object({
	site: z.string().trim().min(1, 'Bitte ein Objekt eingeben.'),
	treeNumber: z.string().trim().min(1, 'Bitte eine Baum-Nr. eingeben.'),
	district: z.string().trim().min(1, 'Bitte einen Bezirk eingeben.'),
	typeSpecies: z.string().trim().min(1, 'Bitte Gattung und Art eingeben.'),
	plantingYear: z
		.number({ invalid_type_error: 'Bitte ein Pflanzjahr eingeben.' })
		.int('Bitte eine ganze Jahreszahl eingeben.')
		.min(1800, 'Das Pflanzjahr muss mindestens 1800 sein.')
		.refine(
			(year) => year <= new Date().getFullYear(),
			'Das Pflanzjahr darf nicht in der Zukunft liegen.',
		),
	easting: coordinate
		.min(100000, 'Der Rechtswert muss mindestens 100000 betragen.')
		.max(900000, 'Der Rechtswert darf höchstens 900000 betragen.'),
	northing: coordinate
		.min(0, 'Der Hochwert darf nicht negativ sein.')
		.max(10000000, 'Der Hochwert darf höchstens 10000000 betragen.'),
	irrigationAreaId: z
		.string()
		.uuid('Ungültiges Bewässerungsgebiet.')
		.nullable(),
});

/** Only archiving requires a reason. Restoring clears the archive metadata. */
export const treeArchiveSchema = z
	.object({
		id: z.string().uuid(),
		archive: z.boolean(),
		reason: z.string().trim(),
	})
	.refine(({ archive, reason }) => !archive || reason.length > 0, {
		path: ['reason'],
		message: 'Bitte einen Archivierungsgrund eingeben.',
	});
