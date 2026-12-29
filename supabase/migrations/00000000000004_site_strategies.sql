-- A site is the same text key used by the tree register and dashboard.
create table public.irrigation_targets_by_site (
	site text primary key check (btrim(site) <> ''),
	is_active boolean not null default true,
	target_max_30cm double precision not null check (target_max_30cm >= 0),
	target_max_60cm double precision not null check (target_max_60cm >= 0),
	target_max_90cm double precision not null check (target_max_90cm >= 0),
	irrigation_litres double precision check (irrigation_litres >= 0)
);

comment on table public.irrigation_targets_by_site is
	'Site-wide soil water tension limits in kPa and water per irrigation in litres. Matched by trees.site.';
comment on column public.irrigation_targets_by_site.is_active is
	'When false the site uses age-based targets, retaining its override for later reuse.';

alter table public.irrigation_targets_by_site enable row level security;
revoke all on public.irrigation_targets_by_site from anon;
grant select, insert, update on public.irrigation_targets_by_site to authenticated;

create policy site_targets_select_planner on public.irrigation_targets_by_site
	for select to authenticated using ((select public.is_app_planner()));

create policy admin_insert on public.irrigation_targets_by_site
	for insert to authenticated with check (
		(select public.current_user_role()) in ('Administrator', 'Super-Administrator')
		and exists (select 1 from public.trees t where t.site = irrigation_targets_by_site.site and not t.is_archived)
	);

create policy admin_update on public.irrigation_targets_by_site
	for update to authenticated
	using ((select public.current_user_role()) in ('Administrator', 'Super-Administrator'))
	with check (
		(select public.current_user_role()) in ('Administrator', 'Super-Administrator')
		and (not is_active or exists (
			select 1 from public.trees t where t.site = irrigation_targets_by_site.site and not t.is_archived
		))
	);

-- Include sites without an override without creating data on page load.
create view public.v_irrigation_strategy_sites with (security_invoker = on) as
select sites.site, coalesce(s.is_active, false) as is_active,
	s.target_max_30cm, s.target_max_60cm, s.target_max_90cm, s.irrigation_litres
from (
	select distinct site from public.trees where not is_archived and btrim(site) <> ''
) sites
left join public.irrigation_targets_by_site s using (site);

revoke all on public.v_irrigation_strategy_sites from anon;
grant select on public.v_irrigation_strategy_sites to authenticated;
