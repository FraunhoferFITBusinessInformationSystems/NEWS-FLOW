import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/supabase';
import { getUserRoleByUserId } from '@/lib/supabase/user-role';
import { isRouteAllowedForRole } from '@/lib/utils/route-access';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Check the caller independently of the page that invoked the server action. */
export async function requireAdmin() {
	const supabase: SupabaseClient<Database> = await createClient();
	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();
	if (error || !user) throw new Error('Authentication required');

	const role = await getUserRoleByUserId(supabase, user.id);
	if (!isRouteAllowedForRole('/admin', role)) {
		throw new Error('Administrator role required');
	}
	return { supabase, userId: user.id };
}
