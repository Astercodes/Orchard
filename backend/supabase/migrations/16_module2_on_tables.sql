-- Module 2 (Academic Command Center) joins Module 1 as a module whose records live in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones','academic'] $$;

-- A restore only touches the modules the saved version actually holds records for, and says which they were.
drop function if exists public.orchard_restore_docs(bigint);
create or replace function public.orchard_restore_docs(p_snapshot bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare fid uuid; sfid uuid; d jsonb; mods text[]; c int := 0;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can restore'; end if;
  select family_id, docs into sfid, d from public.orchard_snapshots where id = p_snapshot;
  if sfid is distinct from fid then raise exception 'version not found'; end if;
  if d is null then return jsonb_build_object('count', 0, 'modules', '[]'::jsonb); end if;
  select coalesce(array_agg(distinct e->>'module'), '{}') into mods from jsonb_array_elements(d) e where e->>'module' = any(public.orchard_table_modules());
  delete from public.orchard_docs where family_id = fid and module = any(mods);
  insert into public.orchard_docs (family_id, child_id, module, path, doc)
  select fid, e->>'child_id', e->>'module', e->>'path', e->'doc' from jsonb_array_elements(d) e where e->>'module' = any(mods) on conflict do nothing;
  get diagnostics c = row_count;
  insert into public.orchard_module_state (family_id, child_id, module, version, updated_by)
  select fid, x.child_id, x.module, 1, auth.uid() from (select distinct e->>'child_id' child_id, e->>'module' module from jsonb_array_elements(d) e where e->>'module' = any(mods)) x
  on conflict (family_id, child_id, module) do update set version = public.orchard_module_state.version + 1, updated_at = now(), updated_by = auth.uid();
  return jsonb_build_object('count', c, 'modules', to_jsonb(mods));
end $$;
revoke all on function public.orchard_restore_docs(bigint) from public, anon;
grant execute on function public.orchard_restore_docs(bigint) to authenticated;
