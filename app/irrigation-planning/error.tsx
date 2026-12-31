'use client';

import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface IrrigationPlanningErrorProps {
	error: Error & { digest?: string };
	reset: () => void;
}

/**
 * Error boundary of /irrigation-planning, shown instead of the page when
 * loading the data fails. The page is a server component, so retrying has to
 * refresh the route (to load the data again) as well as reset the boundary.
 */
export default function IrrigationPlanningError({
	reset,
}: IrrigationPlanningErrorProps) {
	const router = useRouter();
	const [isRetrying, startTransition] = useTransition();

	function handleRetry() {
		startTransition(() => {
			router.refresh();
			reset();
		});
	}

	return (
		<div
			role="alert"
			className="mx-auto mt-6 max-w-xl space-y-4 rounded-xl border bg-card p-6"
		>
			<h1 className="flex items-center gap-2 text-lg font-semibold text-red-700">
				<AlertTriangle className="h-5 w-5" aria-hidden />
				Die Bewässerungsplanung konnte nicht geladen werden
			</h1>
			<p className="text-sm text-muted-foreground">
				Beim Laden der Bewässerungsbereiche ist ein Fehler aufgetreten. Bitte
				versuchen Sie es erneut. Bleibt der Fehler bestehen, wenden Sie sich an
				Ihre Administratorin oder Ihren Administrator.
			</p>
			<Button onClick={handleRetry} disabled={isRetrying}>
				{isRetrying ? 'Wird geladen …' : 'Erneut versuchen'}
			</Button>
		</div>
	);
}
