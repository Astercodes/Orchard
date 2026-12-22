-- Step 1 of moving Module 1 onto its tables: version history now also saves (and restores) the Module 1 records held in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones'] $$;
alter table public.orchard_snapshots add column if not exists docs jsonb;

create or replace function public.orchard_docs_for_snapshot(fid uuid) returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('child_id', child_id, 'module', module, 'path', path, 'doc', doc)), '[]'::jsonb)
  from public.orchard_docs where family_id = fid and module = any(public.orchard_table_modules()) $$;
revoke all on function public.orchard_docs_for_snapshot(uuid) from public, anon, authenticated;

create or replace function public.orchard_snapshot_trg() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if jsonb_array_length(coalesce(old.state->'children', '[]'::jsonb)) = 0 then return new; end if;
  if not exists (select 1 from public.orchard_snapshots where family_id = old.family_id and reason = 'auto' and created_at > now() - interval '6 hours') then
    insert into public.orchard_snapshots (family_id, version, state, docs, reason, created_by) values (old.family_id, old.version, old.state, public.orchard_docs_for_snapshot(old.family_id), 'auto', new.updated_by);
    delete from public.orchard_snapshots where family_id = old.family_id and id not in (select id from public.orchard_snapshots where family_id = old.family_id order by created_at desc limit 30);
  end if;
  return new;
end $$;

create or replace function public.orchard_snapshot_now(p_reason text default 'manual') returns bigint language plpgsql security definer set search_path = public as $$
declare fid uuid; s record; nid bigint;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() limit 1;
  if fid is null then raise exception 'no family'; end if;
  select * into s from public.orchard_goal_state where family_id = fid;
  if not found then return null; end if;
  insert into public.orchard_snapshots (family_id, version, state, docs, reason, created_by) values (fid, s.version, s.state, public.orchard_docs_for_snapshot(fid), left(coalesce(p_reason,'manual'), 40), auth.uid()) returning id into nid;
  delete from public.orchard_snapshots where family_id = fid and id not in (select id from public.orchard_snapshots where family_id = fid order by created_at desc limit 30);
  return nid;
end $$;

-- Puts the saved records back in the record tables (parents only). Versions saved before this step have no records and are skipped.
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
  get diagnostics c = row_count; return c;
end $$;
revoke all on function public.orchard_restore_docs(bigint) from public, anon;
grant execute on function public.orchard_restore_docs(bigint) to authenticated;

create or replace function public.orchard_list_snapshots() returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'created_at', s.created_at, 'reason', s.reason, 'hasRecords', s.docs is not null,
    'children', (select coalesce(jsonb_agg(c->>'name'), '[]'::jsonb) from jsonb_array_elements(coalesce(s.state->'children','[]'::jsonb)) c)) order by s.created_at desc), '[]'::jsonb)
  from public.orchard_snapshots s where s.family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) $$;
revoke all on function public.orchard_list_snapshots() from public, anon; grant execute on function public.orchard_list_snapshots() to authenticated;
