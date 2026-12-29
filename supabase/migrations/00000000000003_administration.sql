-- Existing areas without a section remain addressable by name.
alter table public.irrigation_areas
	add column section text not null default '',
	add column description text,
	add constraint irrigation_areas_section_name_key unique (section, area_name);

comment on column public.irrigation_areas.section is
	'Groups irrigation areas for administration. Empty for legacy areas.';
comment on column public.sensors.match_status is
	'Tree assignment status: matched, unmatched or not_matchable. Older records may be null.';

-- Archived records keep their identity, even if a number is reused.
create unique index trees_active_site_number_idx on public.trees (site, tree_number)
	where not is_archived;

-- Match ADMIN_ROLES. Reading remains subject to the existing planner policies.
do $$
declare
	target text;
	admin_check constant text := $policy$(select public.current_user_role()) in ('Administrator', 'Super-Administrator')$policy$;
begin
	foreach target in array array['trees', 'irrigation_areas', 'sensors', 'irrigation_targets_by_age']
	loop
		execute format('grant insert, update on public.%I to authenticated', target);
		execute format('create policy admin_insert on public.%I for insert to authenticated with check (%s)', target, admin_check);
		execute format('create policy admin_update on public.%I for update to authenticated using (%s) with check (%s)', target, admin_check, admin_check);
	end loop;
end
$$;

-- Serialise assignment and archival on the tree so simultaneous edits cannot
-- leave an active sensor on an archived tree.
create function public.check_sensor_tree() returns trigger
language plpgsql set search_path = '' as $$
begin
	if new.tree_id is not null and (new.is_active or new.tree_id is distinct from old.tree_id) then
		perform 1 from public.trees where id = new.tree_id and not is_archived for update;
		if not found then
			raise exception 'An assigned tree must be available';
		end if;
	end if;
	return new;
end
$$;

create trigger check_sensor_tree
	before insert or update of tree_id, is_active on public.sensors
	for each row execute function public.check_sensor_tree();

create function public.check_tree_links() returns trigger
language plpgsql set search_path = '' as $$
begin
	if new.is_archived and exists (
		select 1 from public.sensors where tree_id = new.id and is_active
	) then
		raise exception 'Active sensors must be unassigned before archival';
	end if;
	if new.irrigation_area_id is not null and new.irrigation_area_id is distinct from old.irrigation_area_id then
		perform 1 from public.irrigation_areas where id = new.irrigation_area_id and is_active for share;
		if not found then
			raise exception 'An assigned irrigation area must be active';
		end if;
	end if;
	return new;
end
$$;

-- AFTER sees the actual operation in an upsert. An update may keep an area
-- that has since been deactivated, but a new tree cannot be assigned to it.
create trigger check_tree_links
	after insert or update of is_archived, irrigation_area_id on public.trees
	for each row execute function public.check_tree_links();

-- One transaction for the form, even when it moves trees from other areas.
-- SECURITY INVOKER keeps both writes subject to the caller's RLS policies.
create function public.save_irrigation_area(
	area_section text, area_label text, area_description text, active boolean,
	tree_ids uuid[], area_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
	saved_id uuid;
	moved integer;
begin
	if nullif(btrim(area_section), '') is null or nullif(btrim(area_label), '') is null then
		raise exception 'Section and name are required';
	end if;
	if area_id is null then
		insert into public.irrigation_areas (section, area_name, description, is_active)
		values (area_section, area_label, nullif(area_description, ''), active)
		returning id into saved_id;
	else
		update public.irrigation_areas
		set section = area_section, area_name = area_label,
			description = nullif(area_description, ''), is_active = active
		where id = area_id returning id into strict saved_id;
	end if;

	if cardinality(tree_ids) > 0 then
		update public.trees
		set irrigation_area_id = saved_id, recently_edited_by = auth.uid(), recently_edited_at = now()
		where id = any(tree_ids) and not is_archived;
		get diagnostics moved = row_count;
		if moved <> cardinality(tree_ids) then
			raise exception 'Tree selection changed';
		end if;
	end if;
	return saved_id;
end
$$;

revoke all on function public.check_tree_links() from public, anon, authenticated;
revoke all on function public.check_sensor_tree() from public, anon, authenticated;
revoke all on function public.save_irrigation_area(text, text, text, boolean, uuid[], uuid) from public, anon;
grant execute on function public.save_irrigation_area(text, text, text, boolean, uuid[], uuid) to authenticated;
