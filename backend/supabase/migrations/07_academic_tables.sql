-- Module 2: Academic Command Center in its own tables.
create table if not exists public.orchard_acad_settings (
  family_id uuid not null, child_id text not null, weights jsonb, homework_rules jsonb, primary key (family_id, child_id));
create table if not exists public.orchard_acad_subjects (
  family_id uuid not null, child_id text not null, subject_id text not null, name text not null, grp text, teacher text,
  threshold numeric, target numeric, action text, primary key (family_id, child_id, subject_id));
create table if not exists public.orchard_acad_entries (
  family_id uuid not null, child_id text not null, entry_id text not null, subject_id text not null,
  type text not null check (type in ('assign','test','mid','final')), title text, date date, marks numeric, max numeric, unverified boolean default false,
  primary key (family_id, child_id, entry_id));
create table if not exists public.orchard_acad_comments (
  family_id uuid not null, child_id text not null, comment_id text not null, subject_id text, date date, text text, primary key (family_id, child_id, comment_id));
create table if not exists public.orchard_acad_homework (
  family_id uuid not null, child_id text not null, item_id text not null, week date not null, week_goal text, subject text, task text, due date,
  est_minutes int, priority text, days jsonb, status text, primary key (family_id, child_id, item_id));
create table if not exists public.orchard_acad_long_tasks (
  family_id uuid not null, child_id text not null, task_id text not null, subject text, title text, set_date date, due date, priority text, progress text, next_step text, notes text,
  primary key (family_id, child_id, task_id));
create table if not exists public.orchard_acad_exams (
  family_id uuid not null, child_id text not null, exam_id text not null, name text, type text, date date, hours numeric, subjects jsonb, detail jsonb, primary key (family_id, child_id, exam_id));
create table if not exists public.orchard_acad_meetings (
  family_id uuid not null, child_id text not null, meeting_id text not null, date date, type text, teacher text, role text, subject text, school text,
  flagged boolean default false, flag_resolved boolean default false, detail jsonb, primary key (family_id, child_id, meeting_id));
create table if not exists public.orchard_acad_semesters (
  family_id uuid not null, child_id text not null, semester_id text not null, name text, school text, year_group text, start_date date, mid_date date, end_date date, detail jsonb,
  primary key (family_id, child_id, semester_id));
create table if not exists public.orchard_acad_projects (
  family_id uuid not null, child_id text not null, project_id text not null, title text, subject text, type text, teacher text, assigned date, due date, mode text, marks text, grade text, detail jsonb,
  primary key (family_id, child_id, project_id));

do $$ declare t text; begin
  foreach t in array array['orchard_acad_settings','orchard_acad_subjects','orchard_acad_entries','orchard_acad_comments','orchard_acad_homework','orchard_acad_long_tasks','orchard_acad_exams','orchard_acad_meetings','orchard_acad_semesters','orchard_acad_projects'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_num(t text) returns numeric language sql immutable as $$ select case when t ~ '^-?\d+(\.\d+)?$' then t::numeric end $$;
create or replace function public.orchard_date(t text) returns date language sql immutable as $$ select case when t ~ '^\d{4}-\d{2}-\d{2}' then left(t, 10)::date end $$;

create or replace function public.orchard_sync_academic(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text; c int; n jsonb := '{}'::jsonb;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_acad_settings where family_id = fid and child_id = cid;
  insert into public.orchard_acad_settings values (fid, cid, p->'weights', p->'rules');

  delete from public.orchard_acad_subjects where family_id = fid and child_id = cid;
  insert into public.orchard_acad_subjects (family_id, child_id, subject_id, name, grp, teacher, threshold, target, action)
  select fid, cid, left(e->>'id', 60), left(coalesce(e->>'name',''), 120), left(e->>'group', 60), left(e->>'teacher', 120), public.orchard_num(e->>'threshold'), public.orchard_num(e->>'target'), left(e->>'action', 2000)
  from jsonb_array_elements(coalesce(p->'subjects','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_acad_entries where family_id = fid and child_id = cid;
  insert into public.orchard_acad_entries (family_id, child_id, entry_id, subject_id, type, title, date, marks, max, unverified)
  select fid, cid, left(e->>'id', 60), left(e->>'subject', 60), e->>'type', left(e->>'title', 300), public.orchard_date(e->>'date'), public.orchard_num(e->>'marks'), public.orchard_num(e->>'max'), coalesce((e->>'unverified')::boolean, false)
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'type' in ('assign','test','mid','final') on conflict do nothing;
  get diagnostics c = row_count; n := n || jsonb_build_object('entries', c);

  delete from public.orchard_acad_comments where family_id = fid and child_id = cid;
  insert into public.orchard_acad_comments (family_id, child_id, comment_id, subject_id, date, text)
  select fid, cid, left(e->>'id', 60), left(e->>'subject', 60), public.orchard_date(e->>'date'), left(e->>'text', 4000) from jsonb_array_elements(coalesce(p->'comments','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_acad_homework where family_id = fid and child_id = cid;
  insert into public.orchard_acad_homework (family_id, child_id, item_id, week, week_goal, subject, task, due, est_minutes, priority, days, status)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'week'), left(e->>'goal', 500), left(e->>'subject', 60), left(e->>'task', 1000), public.orchard_date(e->>'due'),
    public.orchard_num(e->>'est')::int, left(e->>'priority', 20), e->'days', left(e->>'status', 20)
  from jsonb_array_elements(coalesce(p->'homework','[]')) e where e->>'id' is not null and public.orchard_date(e->>'week') is not null on conflict do nothing;
  delete from public.orchard_acad_long_tasks where family_id = fid and child_id = cid;
  insert into public.orchard_acad_long_tasks (family_id, child_id, task_id, subject, title, set_date, due, priority, progress, next_step, notes)
  select fid, cid, left(e->>'id', 60), left(e->>'subject', 60), left(e->>'title', 300), public.orchard_date(e->>'set'), public.orchard_date(e->>'due'), left(e->>'priority', 20), left(e->>'progress', 20), left(e->>'next', 1000), left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'long','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_acad_exams where family_id = fid and child_id = cid;
  insert into public.orchard_acad_exams (family_id, child_id, exam_id, name, type, date, hours, subjects, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'type', 80), public.orchard_date(e->>'date'), public.orchard_num(e->>'hours'), e->'subjects', e->'detail' from jsonb_array_elements(coalesce(p->'exams','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_acad_meetings where family_id = fid and child_id = cid;
  insert into public.orchard_acad_meetings (family_id, child_id, meeting_id, date, type, teacher, role, subject, school, flagged, flag_resolved, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'type', 80), left(e->>'teacher', 120), left(e->>'role', 120), left(e->>'subject', 120), left(e->>'school', 200), coalesce((e->>'flagged')::boolean, false), coalesce((e->>'flagResolved')::boolean, false), e->'detail'
  from jsonb_array_elements(coalesce(p->'meetings','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_acad_semesters where family_id = fid and child_id = cid;
  insert into public.orchard_acad_semesters (family_id, child_id, semester_id, name, school, year_group, start_date, mid_date, end_date, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), left(e->>'school', 200), left(e->>'yearGroup', 60), public.orchard_date(e->>'start'), public.orchard_date(e->>'mid'), public.orchard_date(e->>'end'), e->'detail'
  from jsonb_array_elements(coalesce(p->'semesters','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_acad_projects where family_id = fid and child_id = cid;
  insert into public.orchard_acad_projects (family_id, child_id, project_id, title, subject, type, teacher, assigned, due, mode, marks, grade, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'title', 300), left(e->>'subject', 120), left(e->>'type', 80), left(e->>'teacher', 120), public.orchard_date(e->>'assigned'), public.orchard_date(e->>'due'), left(e->>'mode', 40), left(e->>'marks', 40), left(e->>'grade', 40), e->'detail'
  from jsonb_array_elements(coalesce(p->'projects','[]')) e where e->>'id' is not null on conflict do nothing;
  return n;
end $$;
revoke all on function public.orchard_sync_academic(jsonb) from public, anon;
grant execute on function public.orchard_sync_academic(jsonb) to authenticated;

-- Weighted average per subject, worked out on the server with the same rule as the app (component averages, weights renormalised over those present).
create or replace function public.orchard_academic_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  st as (select coalesce(weights, '{"assign":20,"test":25,"mid":25,"final":30}'::jsonb) w from public.orchard_acad_settings where family_id = (select family_id from fam) and child_id = p_child union all select '{"assign":20,"test":25,"mid":25,"final":30}'::jsonb limit 1),
  comp as (select subject_id, type, avg(marks / max * 100) pct, max(date) last_date, count(*) n
           from public.orchard_acad_entries where family_id = (select family_id from fam) and child_id = p_child and max > 0 and marks is not null group by subject_id, type),
  per as (select c.subject_id, sum(c.n) entries, max(c.last_date) last_date,
            case when sum(coalesce((select (w ->> c.type)::numeric from st), 0)) > 0 then sum(c.pct * coalesce((select (w ->> c.type)::numeric from st), 0)) / sum(coalesce((select (w ->> c.type)::numeric from st), 0)) else avg(c.pct) end overall
          from comp c group by c.subject_id),
  subj as (select s.name, s.threshold, p.overall, p.entries, p.last_date from per p join public.orchard_acad_subjects s on s.subject_id = p.subject_id and s.family_id = (select family_id from fam) and s.child_id = p_child),
  hw as (select count(*) set, count(*) filter (where status = 'done') done from public.orchard_acad_homework where family_id = (select family_id from fam) and child_id = p_child and week >= current_date - 35)
  select jsonb_build_object(
    'subjects', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'average', round(overall::numeric, 1), 'entries', entries, 'below', overall < coalesce(threshold, 60)) order by overall) from subj), '[]'::jsonb),
    'overall', (select round(avg(overall)::numeric, 1) from subj),
    'homework', (select jsonb_build_object('set', set, 'done', done) from hw),
    'exams', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'date', date, 'days', date - current_date) order by date) from public.orchard_acad_exams where family_id = (select family_id from fam) and child_id = p_child and date >= current_date), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'due', due, 'days', due - current_date) order by due) from public.orchard_acad_projects where family_id = (select family_id from fam) and child_id = p_child and due >= current_date), '[]'::jsonb),
    'flags', (select count(*) from public.orchard_acad_meetings where family_id = (select family_id from fam) and child_id = p_child and flagged and not flag_resolved))
$$;
revoke all on function public.orchard_academic_overview(text) from public, anon;
grant execute on function public.orchard_academic_overview(text) to authenticated;
-- School term of a date, same rule as the app: Sep-Dec autumn, Jan-Mar spring, Apr-Aug summer.
create or replace function public.orchard_term(d date) returns text language sql immutable as $$
  select (case when extract(month from d) >= 9 then extract(year from d) else extract(year from d) - 1 end)::int || '-' ||
         (case when extract(month from d) >= 9 then 0 when extract(month from d) <= 3 then 1 else 2 end) $$;

create or replace function public.orchard_academic_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  st as (select coalesce(weights, '{"assign":20,"test":25,"mid":25,"final":30}'::jsonb) w from public.orchard_acad_settings where family_id = (select family_id from fam) and child_id = p_child union all select '{"assign":20,"test":25,"mid":25,"final":30}'::jsonb limit 1),
  comp as (select subject_id, type, avg(marks / max * 100) pct, max(date) last_date, count(*) n
           from public.orchard_acad_entries where family_id = (select family_id from fam) and child_id = p_child and max > 0 and marks is not null
             and public.orchard_term(date) = public.orchard_term(current_date) group by subject_id, type),
  per as (select c.subject_id, sum(c.n) entries, max(c.last_date) last_date,
            case when sum(coalesce((select (w ->> c.type)::numeric from st), 0)) > 0 then sum(c.pct * coalesce((select (w ->> c.type)::numeric from st), 0)) / sum(coalesce((select (w ->> c.type)::numeric from st), 0)) else avg(c.pct) end overall
          from comp c group by c.subject_id),
  subj as (select s.name, s.threshold, p.overall, p.entries from per p join public.orchard_acad_subjects s on s.subject_id = p.subject_id and s.family_id = (select family_id from fam) and s.child_id = p_child),
  hw as (select count(*) set, count(*) filter (where status = 'done') done from public.orchard_acad_homework where family_id = (select family_id from fam) and child_id = p_child and week >= current_date - 35)
  select jsonb_build_object(
    'term', public.orchard_term(current_date),
    'subjects', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'average', round(overall::numeric, 1), 'entries', entries, 'below', overall < coalesce(threshold, 60)) order by overall) from subj), '[]'::jsonb),
    'overall', (select round(avg(overall)::numeric, 1) from subj),
    'homework', (select jsonb_build_object('set', set, 'done', done) from hw),
    'exams', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'date', date, 'days', date - current_date) order by date) from public.orchard_acad_exams where family_id = (select family_id from fam) and child_id = p_child and date >= current_date), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'due', due, 'days', due - current_date) order by due) from public.orchard_acad_projects where family_id = (select family_id from fam) and child_id = p_child and due >= current_date), '[]'::jsonb),
    'flags', (select count(*) from public.orchard_acad_meetings where family_id = (select family_id from fam) and child_id = p_child and flagged and not flag_resolved))
$$;
revoke all on function public.orchard_academic_overview(text) from public, anon;
grant execute on function public.orchard_academic_overview(text) to authenticated;
