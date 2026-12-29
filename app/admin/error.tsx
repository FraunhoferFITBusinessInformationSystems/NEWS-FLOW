'use client';

import { Button } from '@/components/ui/button';

/** Let an administrator retry a failed register request. */
export default function AdminError({ reset }: { reset: () => void }) {
	return (
		<div className="space-y-4">
			<p role="alert">Die Verwaltungsdaten konnten nicht geladen werden.</p>
			<Button onClick={reset}>Erneut versuchen</Button>
		</div>
	);
}
