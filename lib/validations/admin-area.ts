import { z } from 'zod';

/** The selected trees are additions, not a replacement for existing assignments. */
export const adminAreaSchema = z.object({
	id: z.string().uuid().nullable(),
	section: z.string().trim().min(1, 'Bereich ist erforderlich.'),
	name: z.string().trim().min(1, 'Name ist erforderlich.'),
	description: z.string().trim(),
	isActive: z.boolean(),
	treeIds: z.array(z.string().uuid()),
});
