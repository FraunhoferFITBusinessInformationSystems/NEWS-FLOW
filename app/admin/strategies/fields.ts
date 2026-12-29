/** Column order and units shared by the strategy table and form. */
export const strategyFields = [
	{ name: 'tree_site_age', label: 'Standalter (Jahre)' },
	{ name: 'target_max_30cm', label: '30 cm (kPa)' },
	{ name: 'target_max_60cm', label: '60 cm (kPa)' },
	{ name: 'target_max_90cm', label: '90 cm (kPa)' },
	{ name: 'irrigation_litres', label: 'Wassermenge (Liter)' },
] as const;
