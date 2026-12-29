import { z } from 'zod';

/** The same column names drive validation and downloadable templates. */
export const csvColumns = {
	trees: [
		'Objekt',
		'Baum-Nr.',
		'Bezirk',
		'Gattung/Art',
		'Pflanzjahr',
		'Rechtswert',
		'Hochwert',
		'Bereich',
		'Gebiet',
	],
	sensors: [
		'Sensor-ID',
		'Bezeichnung',
		'Aktiv',
		'Objekt',
		'Baum-Nr.',
		'Notizen',
	],
};

/** Leave enough room for the multipart envelope below the Next.js action limit. */
export const csvUploadSchema = z.object({
	file: z
		.instanceof(File, { message: 'Bitte eine CSV-Datei auswählen.' })
		.refine(
			(file) =>
				file.name.toLowerCase().endsWith('.csv') &&
				file.size > 0 &&
				file.size <= 800 * 1024,
			'Bitte eine nicht leere CSV-Datei bis 800 KiB auswählen.',
		),
});
