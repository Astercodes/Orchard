-- Step 2 of moving Module 1 onto its tables: each module of each child has its own version number.
-- A write that was based on an older version is refused, so two parents can't silently overwrite each other.
create table if not exists public.orchard_module_state (
  family_id uuid not null, child_id text not null, module text not null, version int not null default 0, updated_at timestamptz not null default now(), updated_by uuid,
  primary key (family_id, child_id, module));
alter table public.orchard_module_state enable row level security;
drop policy if exists orchard_module_state_read on public.orchard_module_state;
create policy orchard_module_state_read on public.orchard_module_state for select to authenticated using (public.orchard_is_member(family_id));
revoke all on public.orchard_module_state from anon, authenticated; grant select on public.orchard_module_state to authenticated;

create or replace function public.orchard_store_docs(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text; m text; c int; cur int; exp int; nv int;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); m := left(p->>'module', 40);
  if cid is null or cid = '' or m is null or m = '' then raise exception 'child or module missing'; end if;
  if pg_column_size(p) > 12000000 then raise exception 'payload too large'; end if;
  -- lock this module's version row so two writers cannot both pass the check
  insert into public.orchard_module_state (family_id, child_id, module, version) values (fid, cid, m, 0) on conflict do nothing;
  select version into cur from public.orchard_module_state where family_id = fid and child_id = cid and module = m for update;
  if p ? 'expected' and jsonb_typeof(p->'expected') = 'number' then
    exp := (p->>'expected')::int;
    if exp <> cur then raise exception 'conflict: % changed on the cloud (version % now, you had %)', m, cur, exp using errcode = 'P0409'; end if;
  end if;
  delete from public.orchard_docs where family_id = fid and child_id = cid and module = m;
  insert into public.orchard_docs (family_id, child_id, module, path, doc)
  select fid, cid, m, left(e->>'path', 400), e->'doc' from jsonb_array_elements(coalesce(p->'docs','[]')) e where e->>'path' is not null and e->'doc' is not null on conflict do nothing;
  get diagnostics c = row_count;
  nv := cur + 1;
  update public.orchard_module_state set version = nv, updated_at = now(), updated_by = auth.uid() where family_id = fid and child_id = cid and module = m;
  return jsonb_build_object('stored', c, 'version', nv);
end $$;

create or replace function public.orchard_module_versions() returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('child', child_id, 'module', module, 'version', version)), '[]'::jsonb)
  from public.orchard_module_state where family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) $$;
revoke all on function public.orchard_module_versions() from public, anon; grant execute on function public.orchard_module_versions() to authenticated;

-- A restore counts as a change: it moves the version on, so a device holding the old version is told.
create or replace function public.orchard_restore_docs(p_snapshot bigint) returns int language plpgsql security definer set search_path = public as $$
declare fid uuid; sfid uuid; d jsonb; c int := 0;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can restore'; end if;
  select family_id, docs into sfid, d from public.orchard_snapshots where id = p_snapshot;
  if sfid is distinct from fid then raise exception 'version not found'; end if;
  if d is null then return 0; end if;
  delete from public.orchard_docs where family_id = fid and module = any(public.orchard_table_modules());
  insert into public.orchard_docs (family_id, child_id, module, path, doc)
  select fid, e->>'child_id', e->>'module', e->>'path', e->'doc' from jsonb_array_elements(d) e where e->>'module' = any(public.orchard_table_modules()) on conflict do nothing;
  get diagnostics c = row_count;
  insert into public.orchard_module_state (family_id, child_id, module, version, updated_by)
  select fid, x.child_id, x.module, 1, auth.uid() from (select distinct e->>'child_id' child_id, e->>'module' module from jsonb_array_elements(d) e where e->>'module' = any(public.orchard_table_modules())) x
  on conflict (family_id, child_id, module) do update set version = public.orchard_module_state.version + 1, updated_at = now(), updated_by = auth.uid();
  return c;
end $$;
