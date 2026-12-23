-- Module 11: Memory & Legacy Vault in its own tables.
create table if not exists public.orchard_memory_bucket (
  family_id uuid not null, child_id text not null, item_id text not null, phase text, area text, item text, status text, date date, custom boolean, detail jsonb,
  primary key (family_id, child_id, item_id));
create table if not exists public.orchard_memory_stories (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('story','tradition')), story_id text not null, title text, teller text, date date, place text, detail jsonb,
  primary key (family_id, child_id, kind, story_id));
create table if not exists public.orchard_memory_capsule (
  family_id uuid not null, child_id text not null, item_id text not null, what text, kind text, sealed date, open_on date, sender text, status text, detail jsonb,
  primary key (family_id, child_id, item_id));
create table if not exists public.orchard_memory_voice (
  family_id uuid not null, child_id text not null, answer_id text not null, year int, age int, question text, answer text, who text, mood text,
  primary key (family_id, child_id, answer_id));
create table if not exists public.orchard_memory_letters (
  family_id uuid not null, child_id text not null, letter_id text not null, milestone text, status text, date date, happened date, age int, kind text, detail jsonb,
  primary key (family_id, child_id, letter_id));
create table if not exists public.orchard_memory_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_memory_bucket','orchard_memory_stories','orchard_memory_capsule','orchard_memory_voice','orchard_memory_letters','orchard_memory_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_memory(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_memory_bucket where family_id = fid and child_id = cid;
  insert into public.orchard_memory_bucket (family_id, child_id, item_id, phase, area, item, status, date, custom, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'phase', 100), left(e->>'area', 100), left(e->>'item', 500), left(e->>'status', 80), public.orchard_date(e->>'date'), (e->>'custom') in ('true', 't'), e
  from jsonb_array_elements(coalesce(p->'bucket','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_memory_stories where family_id = fid and child_id = cid;
  insert into public.orchard_memory_stories (family_id, child_id, kind, story_id, title, teller, date, place, detail)
  select fid, cid, e->>'kind', left(e->>'id', 60), left(coalesce(e->>'title', e->>'name'), 400), left(e->>'by', 300), public.orchard_date(e->>'date'), left(coalesce(e->>'place', e->>'where'), 300), e
  from jsonb_array_elements(coalesce(p->'stories','[]')) e where e->>'id' is not null and e->>'kind' in ('story','tradition') on conflict do nothing;

  delete from public.orchard_memory_capsule where family_id = fid and child_id = cid;
  insert into public.orchard_memory_capsule (family_id, child_id, item_id, what, kind, sealed, open_on, sender, status, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'what', 400), left(e->>'kind', 100), public.orchard_date(e->>'sealed'), public.orchard_date(e->>'open'), left(e->>'from', 200), left(e->>'status', 80), e
  from jsonb_array_elements(coalesce(p->'capsule','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_memory_voice where family_id = fid and child_id = cid;
  insert into public.orchard_memory_voice (family_id, child_id, answer_id, year, age, question, answer, who, mood)
  select fid, cid, left(e->>'id', 60), public.orchard_num(e->>'year')::int, public.orchard_num(e->>'age')::int, left(e->>'q', 1000), left(e->>'a', 4000), left(e->>'who', 200), left(e->>'mood', 80)
  from jsonb_array_elements(coalesce(p->'voice','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_memory_letters where family_id = fid and child_id = cid;
  insert into public.orchard_memory_letters (family_id, child_id, letter_id, milestone, status, date, happened, age, kind, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'ms', 300), left(e->>'status', 80), public.orchard_date(e->>'date'), public.orchard_date(e->>'happened'), public.orchard_num(e->>'age')::int, left(e->>'kind', 200), e
  from jsonb_array_elements(coalesce(p->'letters','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_memory_entries where family_id = fid and child_id = cid;
  insert into public.orchard_memory_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_memory(jsonb) from public, anon;
grant execute on function public.orchard_sync_memory(jsonb) to authenticated;

create or replace function public.orchard_memory_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'bucket', (select jsonb_build_object('total', count(*), 'done', count(*) filter (where status = 'Done'), 'inProgress', count(*) filter (where status = 'In progress'), 'custom', count(*) filter (where custom)) from public.orchard_memory_bucket where family_id = (select family_id from fam) and child_id = p_child),
    'stories', (select jsonb_build_object('stories', count(*) filter (where kind = 'story'), 'traditions', count(*) filter (where kind = 'tradition')) from public.orchard_memory_stories where family_id = (select family_id from fam) and child_id = p_child),
    'capsule', (select jsonb_build_object('items', count(*), 'sealed', count(*) filter (where status = 'Sealed'), 'nextOpen', min(open_on) filter (where status = 'Sealed' and open_on >= current_date)) from public.orchard_memory_capsule where family_id = (select family_id from fam) and child_id = p_child),
    'voice', (select jsonb_build_object('answers', count(*), 'years', count(distinct year)) from public.orchard_memory_voice where family_id = (select family_id from fam) and child_id = p_child),
    'letters', (select jsonb_build_object('count', count(*), 'sealed', count(*) filter (where status = 'Sealed'), 'delivered', count(*) filter (where status in ('Delivered', 'Opened'))) from public.orchard_memory_letters where family_id = (select family_id from fam) and child_id = p_child))
$$;
revoke all on function public.orchard_memory_overview(text) from public, anon;
grant execute on function public.orchard_memory_overview(text) to authenticated;
