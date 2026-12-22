-- Module 3: Knowledge & Learning OS in its own tables.
create table if not exists public.orchard_learn_interest (
  family_id uuid not null, child_id text not null, inventory_id text not null, year int, date date, band text, by_whom text, top3 jsonb, detail jsonb, primary key (family_id, child_id, inventory_id));
create table if not exists public.orchard_learn_interest_scores (
  family_id uuid not null, child_id text not null, inventory_id text not null, domain text not null,
  parent_score int check (parent_score between 0 and 5), child_score int check (child_score between 0 and 5), primary key (family_id, child_id, inventory_id, domain));
create table if not exists public.orchard_learn_books (
  family_id uuid not null, child_id text not null, book_id text not null, title text, author text, type text, genre text, format text, status text,
  started date, finished date, pages int, rating int check (rating between 0 and 5), reread boolean, takeaway text, note text, primary key (family_id, child_id, book_id));
create table if not exists public.orchard_learn_reading_goals (
  family_id uuid not null, child_id text not null, year int not null, detail jsonb, primary key (family_id, child_id, year));
create table if not exists public.orchard_learn_enrichment (
  family_id uuid not null, child_id text not null, item_id text not null, title text, date date, category text, subject text, hours numeric, rating int, learned text, skills jsonb, reflection text,
  primary key (family_id, child_id, item_id));
create table if not exists public.orchard_learn_mentors (
  family_id uuid not null, child_id text not null, mentor_id text not null, name text, discipline text, category text, role text, org text, status text, started date, detail jsonb,
  primary key (family_id, child_id, mentor_id));
create table if not exists public.orchard_learn_mentor_notes (
  family_id uuid not null, child_id text not null, note_id text not null, kind text not null check (kind in ('session','communication')), mentor_id text, date date, text text,
  primary key (family_id, child_id, note_id));
create table if not exists public.orchard_learn_performances (
  family_id uuid not null, child_id text not null, event_id text not null, kind text not null check (kind in ('event','show','personal_best')), name text, discipline text, date date,
  level text, venue text, outcome int, detail jsonb, primary key (family_id, child_id, event_id));
create table if not exists public.orchard_learn_journal_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, rating numeric, detail jsonb,
  primary key (family_id, child_id, journal, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_learn_interest','orchard_learn_interest_scores','orchard_learn_books','orchard_learn_reading_goals','orchard_learn_enrichment','orchard_learn_mentors','orchard_learn_mentor_notes','orchard_learn_performances','orchard_learn_journal_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_learning(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_learn_interest where family_id = fid and child_id = cid;
  delete from public.orchard_learn_interest_scores where family_id = fid and child_id = cid;
  insert into public.orchard_learn_interest (family_id, child_id, inventory_id, year, date, band, by_whom, top3, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_num(e->>'year')::int, public.orchard_date(e->>'date'), left(e->>'band', 10), left(e->>'by', 120), e->'top', jsonb_build_object('actions', e->'actions', 'reflection', e->'reflection', 'school', e->'school', 'dom', e->'dom')
  from jsonb_array_elements(coalesce(p->'interest','[]')) e where e->>'id' is not null on conflict do nothing;
  insert into public.orchard_learn_interest_scores (family_id, child_id, inventory_id, domain, parent_score, child_score)
  select fid, cid, left(e->>'id', 60), left(k.key, 40), least(5, greatest(0, coalesce(public.orchard_num(k.value->>'p'), 0)::int)), least(5, greatest(0, coalesce(public.orchard_num(k.value->>'c'), 0)::int))
  from jsonb_array_elements(coalesce(p->'interest','[]')) e, jsonb_each(coalesce(e->'dom','{}')) k where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_learn_books where family_id = fid and child_id = cid;
  insert into public.orchard_learn_books (family_id, child_id, book_id, title, author, type, genre, format, status, started, finished, pages, rating, reread, takeaway, note)
  select fid, cid, left(e->>'id', 60), left(e->>'title', 300), left(e->>'author', 200), left(e->>'type', 60), left(e->>'genre', 80), left(e->>'format', 40), left(e->>'status', 20), public.orchard_date(e->>'started'), public.orchard_date(e->>'finished'),
    public.orchard_num(e->>'pages')::int, least(5, greatest(0, coalesce(public.orchard_num(e->>'rating'), 0)::int)), coalesce((e->>'reread')::boolean, false), left(e->>'takeaway', 2000), left(e->>'note', 2000)
  from jsonb_array_elements(coalesce(p->'books','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_learn_reading_goals where family_id = fid and child_id = cid;
  insert into public.orchard_learn_reading_goals select fid, cid, k.key::int, k.value from jsonb_each(coalesce(p->'readGoals','{}')) k where k.key ~ '^\d{4}$';

  delete from public.orchard_learn_enrichment where family_id = fid and child_id = cid;
  insert into public.orchard_learn_enrichment (family_id, child_id, item_id, title, date, category, subject, hours, rating, learned, skills, reflection)
  select fid, cid, left(e->>'id', 60), left(e->>'title', 300), public.orchard_date(e->>'date'), left(e->>'cat', 80), left(e->>'subject', 80), public.orchard_num(e->>'hours'), public.orchard_num(e->>'rating')::int, left(e->>'learned', 2000), e->'skills', left(e->>'reflection', 2000)
  from jsonb_array_elements(coalesce(p->'enrich','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_learn_mentors where family_id = fid and child_id = cid;
  insert into public.orchard_learn_mentors (family_id, child_id, mentor_id, name, discipline, category, role, org, status, started, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), left(e->>'discipline', 200), left(e->>'cat', 80), left(e->>'role', 200), left(e->>'org', 200), left(e->>'status', 30), public.orchard_date(e->>'started'), e
  from jsonb_array_elements(coalesce(p->'mentors','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_learn_mentor_notes where family_id = fid and child_id = cid;
  insert into public.orchard_learn_mentor_notes (family_id, child_id, note_id, kind, mentor_id, date, text)
  select fid, cid, left(e->>'id', 60), e->>'kind', left(coalesce(e->>'mentor', e->>'with'), 120), public.orchard_date(e->>'date'), left(e->>'text', 4000)
  from jsonb_array_elements(coalesce(p->'mentorNotes','[]')) e where e->>'id' is not null and e->>'kind' in ('session','communication') on conflict do nothing;

  delete from public.orchard_learn_performances where family_id = fid and child_id = cid;
  insert into public.orchard_learn_performances (family_id, child_id, event_id, kind, name, discipline, date, level, venue, outcome, detail)
  select fid, cid, left(e->>'id', 60), e->>'kind', left(coalesce(e->>'name', e->>'metric'), 300), left(e->>'discipline', 200), public.orchard_date(coalesce(e->>'date', null)), left(e->>'level', 80), left(e->>'venue', 200), public.orchard_num(e->>'outcome')::int, e
  from jsonb_array_elements(coalesce(p->'performances','[]')) e where e->>'id' is not null and e->>'kind' in ('event','show','personal_best') on conflict do nothing;

  delete from public.orchard_learn_journal_entries where family_id = fid and child_id = cid;
  insert into public.orchard_learn_journal_entries (family_id, child_id, journal, entry_id, collection, date, title, rating, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(e->>'collection', 40), public.orchard_date(e->>'date'), left(e->>'title', 300), public.orchard_num(e->>'rating'), e->'detail'
  from jsonb_array_elements(coalesce(p->'journals','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_learning(jsonb) from public, anon;
grant execute on function public.orchard_sync_learning(jsonb) to authenticated;

create or replace function public.orchard_learning_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  b as (select * from public.orchard_learn_books where family_id = (select family_id from fam) and child_id = p_child),
  yr as (select extract(year from coalesce(finished, started))::int y, count(*) filter (where status <> 'reading' and status <> 'dropped') n, sum(pages) filter (where status <> 'reading' and status <> 'dropped') pages,
         round(avg(nullif(rating, 0))::numeric, 1) rating from b where coalesce(finished, started) is not null group by 1),
  en as (select category, sum(hours) hours, count(*) n from public.orchard_learn_enrichment where family_id = (select family_id from fam) and child_id = p_child group by category),
  iv as (select inventory_id from public.orchard_learn_interest where family_id = (select family_id from fam) and child_id = p_child order by year desc, date desc limit 1),
  top as (select domain, round(((parent_score + child_score) / case when parent_score > 0 and child_score > 0 then 2.0 else 1.0 end)::numeric, 1) score
          from public.orchard_learn_interest_scores where family_id = (select family_id from fam) and child_id = p_child and inventory_id = (select inventory_id from iv) order by 2 desc limit 3),
  jn as (select journal, count(*) n from public.orchard_learn_journal_entries where family_id = (select family_id from fam) and child_id = p_child group by journal)
  select jsonb_build_object(
    'reading', coalesce((select jsonb_agg(jsonb_build_object('year', y, 'books', n, 'pages', pages, 'rating', rating) order by y) from yr), '[]'::jsonb),
    'enrichment', coalesce((select jsonb_agg(jsonb_build_object('category', category, 'hours', hours, 'items', n) order by hours desc) from en), '[]'::jsonb),
    'topInterests', coalesce((select jsonb_agg(jsonb_build_object('domain', domain, 'score', score) order by score desc) from top), '[]'::jsonb),
    'journals', coalesce((select jsonb_agg(jsonb_build_object('journal', journal, 'entries', n) order by n desc) from jn), '[]'::jsonb),
    'mentors', (select count(*) from public.orchard_learn_mentors where family_id = (select family_id from fam) and child_id = p_child and status = 'active'),
    'upcoming', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'date', date, 'days', date - current_date) order by date) from public.orchard_learn_performances where family_id = (select family_id from fam) and child_id = p_child and kind = 'show' and date >= current_date), '[]'::jsonb))
$$;
revoke all on function public.orchard_learning_overview(text) from public, anon;
grant execute on function public.orchard_learning_overview(text) to authenticated;
