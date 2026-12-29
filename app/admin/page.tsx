import { redirect } from 'next/navigation';

/** Open the first register when visiting the administration root. */
export default function AdminPage() {
	redirect('/admin/trees');
}
