-- Module 12: Parent-Child Review System in its own tables.
create table if not exists public.orchard_review_reviews (
  family_id uuid not null, child_id text not null, period text not null check (period in ('weekly','monthly','quarterly','annual')), review_id text not null,
  date date, period_label text, who text, word text, mood text, rating numeric, age int, area_ratings jsonb, detail jsonb,
  primary key (family_id, child_id, period, review_id));
create table if not exists public.orchard_review_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_review_reviews','orchard_review_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_review(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_review_reviews where family_id = fid and child_id = cid;
  insert into public.orchard_review_reviews (family_id, child_id, period, review_id, date, period_label, who, word, mood, rating, age, area_ratings, detail)
  select fid, cid, e->>'period', left(e->>'id', 60),
    public.orchard_date(coalesce(e->>'date', e->>'week')),
    left(coalesce(e->>'week', e->>'q' || ' ' || coalesce(e->>'year', ''), e->>'year'), 40),
    left(e->>'who', 200), left(e->>'word', 120), left(e->>'mood', 80),
    public.orchard_num(coalesce(e->>'rating', e->>'overall')), public.orchard_num(e->>'age')::int,
    (select coalesce(jsonb_object_agg(k, v), '{}') from jsonb_each(e) x(k, v) where k ~ '^r[a-z]+$' and k not in ('rating')), e
  from jsonb_array_elements(coalesce(p->'reviews','[]')) e where e->>'id' is not null and e->>'period' in ('weekly','monthly','quarterly','annual') on conflict do nothing;

  delete from public.orchard_review_entries where family_id = fid and child_id = cid;
  insert into public.orchard_review_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_review(jsonb) from public, anon;
grant execute on function public.orchard_sync_review(jsonb) to authenticated;

create or replace function public.orchard_review_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  r as (select * from public.orchard_review_reviews where family_id = (select family_id from fam) and child_id = p_child)
  select jsonb_build_object(
    'weekly', (select count(*) from r where period = 'weekly'),
    'monthly', (select count(*) from r where period = 'monthly'),
    'quarterly', (select count(*) from r where period = 'quarterly'),
    'annual', (select count(*) from r where period = 'annual'),
    'recentWeeks', (select count(*) from r where period = 'weekly' and date >= current_date - 56),
    'weeklyAvg', (select round(avg(rating)::numeric, 1) from r where period = 'weekly' and rating is not null and date >= current_date - 84),
    'latestWeek', (select jsonb_build_object('date', date, 'rating', rating, 'word', word) from r where period = 'weekly' order by date desc nulls last limit 1),
    'latestQuarter', (select jsonb_build_object('label', period_label, 'rating', rating, 'word', word) from r where period = 'quarterly' order by date desc nulls last limit 1),
    'latestYear', (select jsonb_build_object('label', period_label, 'rating', rating, 'word', word) from r where period = 'annual' order by date desc nulls last limit 1))
$$;
revoke all on function public.orchard_review_overview(text) from public, anon;
grant execute on function public.orchard_review_overview(text) to authenticated;
