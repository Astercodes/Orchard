-- Lossless per-record storage for every module. Each record of the app's data is stored whole, so the tables alone can rebuild a child's data.
create table if not exists public.orchard_docs (
  family_id uuid not null, child_id text not null, module text not null, path text not null, doc jsonb not null,
  updated_at timestamptz not null default now(), primary key (family_id, child_id, module, path));
alter table public.orchard_docs enable row level security;
drop policy if exists orchard_docs_read on public.orchard_docs;
create policy orchard_docs_read on public.orchard_docs for select to authenticated using (public.orchard_is_member(family_id));
revoke all on public.orchard_docs from anon, authenticated; grant select on public.orchard_docs to authenticated;

create or replace function public.orchard_store_docs(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text; m text; c int;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); m := left(p->>'module', 40);
  if cid is null or cid = '' or m is null or m = '' then raise exception 'child or module missing'; end if;
  if pg_column_size(p) > 12000000 then raise exception 'payload too large'; end if;
  delete from public.orchard_docs where family_id = fid and child_id = cid and module = m;
  insert into public.orchard_docs (family_id, child_id, module, path, doc)
  select fid, cid, m, left(e->>'path', 400), e->'doc' from jsonb_array_elements(coalesce(p->'docs','[]')) e where e->>'path' is not null and e->'doc' is not null on conflict do nothing;
  get diagnostics c = row_count;
  return jsonb_build_object('stored', c);
end $$;
revoke all on function public.orchard_store_docs(jsonb) from public, anon;
grant execute on function public.orchard_store_docs(jsonb) to authenticated;

create or replace function public.orchard_read_docs(p_child text, p_module text) returns jsonb
language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('path', path, 'doc', doc) order by path), '[]'::jsonb)
  from public.orchard_docs where family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) and child_id = p_child and module = p_module
$$;
revoke all on function public.orchard_read_docs(text, text) from public, anon;
grant execute on function public.orchard_read_docs(text, text) to authenticated;

create or replace function public.orchard_doc_counts() returns jsonb
language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('child', child_id, 'module', module, 'docs', n) order by child_id, module), '[]'::jsonb)
  from (select child_id, module, count(*) n from public.orchard_docs where family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) group by 1, 2) x
$$;
revoke all on function public.orchard_doc_counts() from public, anon;
grant execute on function public.orchard_doc_counts() to authenticated;
-- Erase now also clears every per-record table (modules 1 to 4 and the lossless docs), found by looking for a family_id column.
create or replace function public.orchard_erase_cloud(p_delete_account boolean default false) returns void
language plpgsql security definer set search_path = public, auth as $$
declare fid uuid; others int; t text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select family_id into fid from public.orchard_members where user_id = auth.uid() limit 1;
  if fid is not null then
    select count(*) into others from public.orchard_members where family_id = fid and user_id <> auth.uid() and role = 'parent';
    if others = 0 then
      for t in select c.table_name from information_schema.columns c join information_schema.tables x on x.table_schema = c.table_schema and x.table_name = c.table_name and x.table_type = 'BASE TABLE'
               where c.table_schema = 'public' and c.column_name = 'family_id' and c.table_name like 'orchard\_%' and c.table_name <> 'orchard_members' loop
        execute format('delete from public.%I where family_id = $1', t) using fid;
      end loop;
      delete from public.orchard_members where family_id = fid;
    elsif p_delete_account then
      delete from public.orchard_members where user_id = auth.uid();
    else
      raise exception 'Another parent shares this family. Remove them first, or delete only your account.';
    end if;
  end if;
  if p_delete_account then delete from auth.users where id = auth.uid(); end if;
end $$;
revoke all on function public.orchard_erase_cloud(boolean) from public, anon;
grant execute on function public.orchard_erase_cloud(boolean) to authenticated;
-- Removes cloud records of children that no longer exist on the family's device (called after each sync).
create or replace function public.orchard_prune_children(p_keep text[]) returns int
language plpgsql security definer set search_path = public as $$
declare fid uuid; t text; n int := 0; c int;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  for t in select x.table_name from information_schema.columns x join information_schema.tables y on y.table_schema = x.table_schema and y.table_name = x.table_name and y.table_type = 'BASE TABLE'
           where x.table_schema = 'public' and x.column_name = 'child_id' and x.table_name like 'orchard\_%' loop
    execute format('delete from public.%I where family_id = $1 and child_id <> all($2)', t) using fid, coalesce(p_keep, '{}');
    get diagnostics c = row_count; n := n + c;
  end loop;
  return n;
end $$;
revoke all on function public.orchard_prune_children(text[]) from public, anon;
grant execute on function public.orchard_prune_children(text[]) to authenticated;
