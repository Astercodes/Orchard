-- Module 1: Goal Planner OS, one table per kind of record. Written only through orchard_sync_goal_planner (validated); members can read.
create table if not exists public.orchard_children (
  family_id uuid not null, child_id text not null, name text not null, dob date, parent text,
  updated_at timestamptz not null default now(), primary key (family_id, child_id));
create table if not exists public.orchard_monthly_sheets (
  family_id uuid not null, child_id text not null, month text not null check (month ~ '^\d{4}-\d{2}$'),
  focus_word text, reflection jsonb, primary key (family_id, child_id, month));
create table if not exists public.orchard_monthly_goals (
  family_id uuid not null, child_id text not null, goal_id text not null, month text not null check (month ~ '^\d{4}-\d{2}$'),
  area text not null, text text not null, priority text check (priority in ('high','medium','low')),
  success text, parent_helps text, mid_check text check (mid_check in ('on','attention','off','none')),
  status text not null default 'notstarted' check (status in ('complete','progress','missed','notstarted')), notes text,
  primary key (family_id, child_id, goal_id));
create table if not exists public.orchard_annual_goals (
  family_id uuid not null, child_id text not null, goal_id text not null, year int not null, area text not null,
  text text not null, success text, parent_help text, quarters jsonb, primary key (family_id, child_id, goal_id));
create table if not exists public.orchard_annual_plans (
  family_id uuid not null, child_id text not null, year int not null, vision jsonb, profile jsonb, wishes jsonb, primary key (family_id, child_id, year));
create table if not exists public.orchard_sprints (
  family_id uuid not null, child_id text not null, quarter text not null, idx int not null, theme text, start_date date, end_date date,
  area text, goal text, success text, commitment text, why text, weeks jsonb, checkins jsonb, primary key (family_id, child_id, quarter, idx));
create table if not exists public.orchard_habits (
  family_id uuid not null, child_id text not null, month text not null check (month ~ '^\d{4}-\d{2}$'), habit_id text not null,
  area text, name text not null, word text, primary key (family_id, child_id, month, habit_id));
create table if not exists public.orchard_habit_ticks (
  family_id uuid not null, child_id text not null, month text not null, habit_id text not null, day int not null check (day between 1 and 31),
  primary key (family_id, child_id, month, habit_id, day));
create table if not exists public.orchard_milestones (
  family_id uuid not null, child_id text not null, milestone_id text not null, name text not null, date date, type text, readiness text, vision text,
  weeks jsonb, detail jsonb, primary key (family_id, child_id, milestone_id));

do $$ declare t text; begin
  foreach t in array array['orchard_children','orchard_monthly_sheets','orchard_monthly_goals','orchard_annual_goals','orchard_annual_plans','orchard_sprints','orchard_habits','orchard_habit_ticks','orchard_milestones'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_goal_planner(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text; n jsonb := '{}'::jsonb; x jsonb; c int;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->'child'->>'id', 60);
  if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  insert into public.orchard_children (family_id, child_id, name, dob, parent, updated_at)
  values (fid, cid, left(coalesce(p->'child'->>'name','Child'), 120), nullif(p->'child'->>'dob','')::date, left(p->'child'->>'parent', 120), now())
  on conflict (family_id, child_id) do update set name = excluded.name, dob = excluded.dob, parent = excluded.parent, updated_at = now();

  delete from public.orchard_monthly_sheets where family_id = fid and child_id = cid;
  insert into public.orchard_monthly_sheets (family_id, child_id, month, focus_word, reflection)
  select fid, cid, e->>'month', left(e->>'focus', 80), e->'reflection' from jsonb_array_elements(coalesce(p->'sheets','[]')) e where e->>'month' ~ '^\d{4}-\d{2}$';

  delete from public.orchard_monthly_goals where family_id = fid and child_id = cid;
  insert into public.orchard_monthly_goals (family_id, child_id, goal_id, month, area, text, priority, success, parent_helps, mid_check, status, notes)
  select fid, cid, left(e->>'id', 60), e->>'month', left(coalesce(e->>'area','other'), 40), left(coalesce(e->>'text',''), 1000),
    case when e->>'priority' in ('high','medium','low') then e->>'priority' end, left(e->>'success', 1000), left(e->>'parentHelps', 1000),
    case when e->>'mid' in ('on','attention','off','none') then e->>'mid' end,
    case when e->>'status' in ('complete','progress','missed','notstarted') then e->>'status' else 'notstarted' end, left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'goals','[]')) e where e->>'month' ~ '^\d{4}-\d{2}$' and e->>'id' is not null
  on conflict do nothing;
  get diagnostics c = row_count; n := n || jsonb_build_object('monthly_goals', c);

  delete from public.orchard_annual_plans where family_id = fid and child_id = cid;
  insert into public.orchard_annual_plans (family_id, child_id, year, vision, profile, wishes)
  select fid, cid, (e->>'year')::int, e->'vision', e->'profile', e->'wishes' from jsonb_array_elements(coalesce(p->'annualPlans','[]')) e where e->>'year' ~ '^\d{4}$';
  delete from public.orchard_annual_goals where family_id = fid and child_id = cid;
  insert into public.orchard_annual_goals (family_id, child_id, goal_id, year, area, text, success, parent_help, quarters)
  select fid, cid, left(e->>'id', 60), (e->>'year')::int, left(coalesce(e->>'area','other'), 40), left(coalesce(e->>'text',''), 1000), left(e->>'success', 1000), left(e->>'parent', 1000), e->'q'
  from jsonb_array_elements(coalesce(p->'annualGoals','[]')) e where e->>'year' ~ '^\d{4}$' and e->>'id' is not null on conflict do nothing;

  delete from public.orchard_sprints where family_id = fid and child_id = cid;
  insert into public.orchard_sprints (family_id, child_id, quarter, idx, theme, start_date, end_date, area, goal, success, commitment, why, weeks, checkins)
  select fid, cid, left(e->>'quarter', 20), (e->>'idx')::int, left(e->>'theme', 200), nullif(e->>'start','')::date, nullif(e->>'end','')::date, left(e->>'area', 40), left(e->>'goal', 1000), left(e->>'success', 1000), left(e->>'commitment', 1000), left(e->>'why', 1000), e->'weeks', e->'checkins'
  from jsonb_array_elements(coalesce(p->'sprints','[]')) e where e->>'quarter' is not null on conflict do nothing;

  delete from public.orchard_habits where family_id = fid and child_id = cid;
  delete from public.orchard_habit_ticks where family_id = fid and child_id = cid;
  insert into public.orchard_habits (family_id, child_id, month, habit_id, area, name, word)
  select fid, cid, e->>'month', left(e->>'id', 80), left(e->>'area', 40), left(coalesce(e->>'name',''), 300), left(e->>'word', 80)
  from jsonb_array_elements(coalesce(p->'habits','[]')) e where e->>'month' ~ '^\d{4}-\d{2}$' and e->>'id' is not null on conflict do nothing;
  insert into public.orchard_habit_ticks (family_id, child_id, month, habit_id, day)
  select fid, cid, e->>'month', left(e->>'id', 80), d::int from jsonb_array_elements(coalesce(p->'ticks','[]')) e, jsonb_array_elements_text(e->'days') d
  where e->>'month' ~ '^\d{4}-\d{2}$' and d::int between 1 and 31 on conflict do nothing;

  delete from public.orchard_milestones where family_id = fid and child_id = cid;
  insert into public.orchard_milestones (family_id, child_id, milestone_id, name, date, type, readiness, vision, weeks, detail)
  select fid, cid, left(e->>'id', 60), left(coalesce(e->>'name',''), 300), nullif(e->>'date','')::date, left(e->>'type', 60), left(e->>'readiness', 200), left(e->>'vision', 2000), e->'weeks', e->'detail'
  from jsonb_array_elements(coalesce(p->'milestones','[]')) e where e->>'id' is not null on conflict do nothing;

  return n;
end $$;
revoke all on function public.orchard_sync_goal_planner(jsonb) from public, anon;
grant execute on function public.orchard_sync_goal_planner(jsonb) to authenticated;

-- Server-side reading of the same records: completion by month and area, habit consistency, upcoming milestones.
create or replace function public.orchard_goal_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  g as (select * from public.orchard_monthly_goals where family_id = (select family_id from fam) and child_id = p_child),
  by_month as (select month, count(*) goals, count(*) filter (where status = 'complete') complete from g group by month),
  by_area as (select area, count(*) goals, count(*) filter (where status = 'complete') complete from g where status <> 'notstarted' or month < to_char(now(), 'YYYY-MM') group by area),
  hb as (select month, count(distinct habit_id) habits from public.orchard_habits where family_id = (select family_id from fam) and child_id = p_child group by month),
  tk as (select month, count(*) ticks from public.orchard_habit_ticks where family_id = (select family_id from fam) and child_id = p_child group by month)
  select jsonb_build_object(
    'months', coalesce((select jsonb_agg(jsonb_build_object('month', month, 'goals', goals, 'complete', complete) order by month) from by_month), '[]'::jsonb),
    'areas', coalesce((select jsonb_agg(jsonb_build_object('area', area, 'goals', goals, 'complete', complete) order by area) from by_area), '[]'::jsonb),
    'habits', coalesce((select jsonb_agg(jsonb_build_object('month', hb.month, 'habits', hb.habits, 'ticks', coalesce(tk.ticks, 0)) order by hb.month) from hb left join tk using (month)), '[]'::jsonb),
    'milestones', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'date', date, 'days', date - current_date) order by date) from public.orchard_milestones where family_id = (select family_id from fam) and child_id = p_child and date >= current_date), '[]'::jsonb))
$$;
revoke all on function public.orchard_goal_overview(text) from public, anon;
grant execute on function public.orchard_goal_overview(text) to authenticated;
