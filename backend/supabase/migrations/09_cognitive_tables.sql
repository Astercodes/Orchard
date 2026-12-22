-- Module 4: Cognitive Growth Lab in its own tables.
create table if not exists public.orchard_cog_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, domain text, score numeric, detail jsonb,
  primary key (family_id, child_id, journal, entry_id));
create table if not exists public.orchard_cog_brain_days (
  family_id uuid not null, child_id text not null, month text not null check (month ~ '^\d{4}-\d{2}$'), day int not null check (day between 1 and 31),
  done boolean not null default false, reaction text, note text, primary key (family_id, child_id, month, day));
create table if not exists public.orchard_cog_brain_months (
  family_id uuid not null, child_id text not null, month text not null check (month ~ '^\d{4}-\d{2}$'), detail jsonb, primary key (family_id, child_id, month));
create table if not exists public.orchard_cog_maths (
  family_id uuid not null, child_id text not null, concept_id text not null, status text, date date, evidence text, primary key (family_id, child_id, concept_id));
create table if not exists public.orchard_cog_maths_reviews (
  family_id uuid not null, child_id text not null, idx int not null, date date, detail jsonb, primary key (family_id, child_id, idx));

do $$ declare t text; begin
  foreach t in array array['orchard_cog_entries','orchard_cog_brain_days','orchard_cog_brain_months','orchard_cog_maths','orchard_cog_maths_reviews'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_cognitive(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_cog_entries where family_id = fid and child_id = cid;
  insert into public.orchard_cog_entries (family_id, child_id, journal, entry_id, collection, date, title, domain, score, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(e->>'collection', 40), public.orchard_date(e->>'date'), left(e->>'title', 400), left(e->>'domain', 80), public.orchard_num(e->>'score'), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;

  delete from public.orchard_cog_brain_days where family_id = fid and child_id = cid;
  insert into public.orchard_cog_brain_days (family_id, child_id, month, day, done, reaction, note)
  select fid, cid, m.key, d.key::int, coalesce((d.value->>'done')::boolean, false), left(d.value->>'react', 40), left(d.value->>'n', 1000)
  from jsonb_each(coalesce(p->'brainDone','{}')) m, jsonb_each(m.value) d where m.key ~ '^\d{4}-\d{2}$' and d.key ~ '^\d{1,2}$' and d.key::int between 1 and 31 on conflict do nothing;
  delete from public.orchard_cog_brain_months where family_id = fid and child_id = cid;
  insert into public.orchard_cog_brain_months (family_id, child_id, month, detail)
  select fid, cid, m.key, m.value from jsonb_each(coalesce(p->'brainMonths','{}')) m where m.key ~ '^\d{4}-\d{2}$';

  delete from public.orchard_cog_maths where family_id = fid and child_id = cid;
  insert into public.orchard_cog_maths (family_id, child_id, concept_id, status, date, evidence)
  select fid, cid, left(k.key, 40), left(k.value->>'s', 40), public.orchard_date(k.value->>'date'), left(k.value->>'ev', 1000) from jsonb_each(coalesce(p->'maths','{}')) k;
  delete from public.orchard_cog_maths_reviews where family_id = fid and child_id = cid;
  insert into public.orchard_cog_maths_reviews (family_id, child_id, idx, date, detail)
  select fid, cid, (r.ord - 1)::int, public.orchard_date(r.val->>'date'), r.val from jsonb_array_elements(coalesce(p->'mathsReviews','[]')) with ordinality r(val, ord);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_cognitive(jsonb) from public, anon;
grant execute on function public.orchard_sync_cognitive(jsonb) to authenticated;

create or replace function public.orchard_cognitive_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  en as (select * from public.orchard_cog_entries where family_id = (select family_id from fam) and child_id = p_child),
  bd as (select month, count(*) filter (where done) done, count(*) filter (where reaction in ('Loved it','Liked it')) liked from public.orchard_cog_brain_days where family_id = (select family_id from fam) and child_id = p_child group by month),
  mt as (select status, count(*) n from public.orchard_cog_maths where family_id = (select family_id from fam) and child_id = p_child group by status),
  mem as (select count(*) n, round(avg(score)::numeric, 1) retention, sum(public.orchard_num(detail->>'mins')) mins from en where journal = 'memory' and collection = 'sessions')
  select jsonb_build_object(
    'brain', coalesce((select jsonb_agg(jsonb_build_object('month', month, 'done', done, 'liked', liked) order by month) from bd), '[]'::jsonb),
    'maths', coalesce((select jsonb_object_agg(coalesce(status, 'Not started'), n) from mt), '{}'::jsonb),
    'memory', (select jsonb_build_object('sessions', n, 'retention', retention, 'minutes', coalesce(mins, 0)) from mem),
    'curiosityByDomain', coalesce((select jsonb_agg(jsonb_build_object('domain', domain, 'n', n) order by n desc) from (select domain, count(*) n from en where journal = 'curiosity' and collection = 'entries' group by domain) x), '[]'::jsonb),
    'journals', coalesce((select jsonb_agg(jsonb_build_object('journal', journal, 'entries', n) order by n desc) from (select journal, count(*) n from en group by journal) x), '[]'::jsonb))
$$;
revoke all on function public.orchard_cognitive_overview(text) from public, anon;
grant execute on function public.orchard_cognitive_overview(text) to authenticated;
