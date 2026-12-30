-- Role helpers for the administration and gardener pages.
--
-- Counterparts of is_app_planner() in 00000000000002_rls.sql, for the policies
-- of the administration pages and the irrigation rounds. They mirror
-- ADMIN_ROLES and GARDENING_ROLES in lib/utils/route-access.ts; keep both in
-- sync when a role group changes.
--
-- Same pattern as is_app_planner(): built on current_user_role(), search_path
-- pinned to the empty string, STABLE so a policy that wraps the call in a
-- sub-select evaluates it once per statement.

create function public.is_app_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
	select coalesce(
		public.current_user_role() in (
			'Administrator',
			'Super-Administrator'
		),
		false
	)
$$;

comment on function public.is_app_admin() is
	'True for the roles that may open the administration pages. Mirrors ADMIN_ROLES in lib/utils/route-access.ts.';

create function public.is_app_gardener()
returns boolean
language sql
stable
set search_path = ''
as $$
	select coalesce(
		public.current_user_role() in (
			'Gärtner:in',
			'Super-Administrator'
		),
		false
	)
$$;

comment on function public.is_app_gardener() is
	'True for the roles that may open the gardener pages. Mirrors GARDENING_ROLES in lib/utils/route-access.ts.';

-- Functions are executable by PUBLIC on creation, anon included. Only signed-in
-- users evaluate these policies.
revoke all on function public.is_app_admin() from public;
revoke all on function public.is_app_gardener() from public;

grant execute on function public.is_app_admin() to authenticated;
grant execute on function public.is_app_gardener() to authenticated;
