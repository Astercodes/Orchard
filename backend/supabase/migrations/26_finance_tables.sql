-- Module 10: Financial Literacy & Future Planning OS in its own tables.
create table if not exists public.orchard_finance_allowance (
  family_id uuid not null, child_id text not null, week_id text not null, date date, allowance numeric, chores numeric, gifts numeric, other numeric, save numeric, give numeric, spend numeric, note text,
  primary key (family_id, child_id, week_id));
create table if not exists public.orchard_finance_goals (
  family_id uuid not null, child_id text not null, goal_id text not null, name text, category text, target numeric, weekly numeric, start date, status text, detail jsonb,
  primary key (family_id, child_id, goal_id));
create table if not exists public.orchard_finance_hustle (
  family_id uuid not null, child_id text not null, hustle_id text not null, what text, date date, kind text, hours numeric, revenue numeric, costs numeric, detail jsonb,
  primary key (family_id, child_id, hustle_id));
create table if not exists public.orchard_finance_fund (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('contribution','valuation')), item_id text not null, source text, date date, amount numeric, note text,
  primary key (family_id, child_id, kind, item_id));
create table if not exists public.orchard_finance_audit (
  family_id uuid not null, child_id text not null, audit_id text not null, item text, amount numeric, class text, value numeric, why text,
  primary key (family_id, child_id, audit_id));
create table if not exists public.orchard_finance_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_finance_allowance','orchard_finance_goals','orchard_finance_hustle','orchard_finance_fund','orchard_finance_audit','orchard_finance_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_finance(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_finance_allowance where family_id = fid and child_id = cid;
  insert into public.orchard_finance_allowance (family_id, child_id, week_id, date, allowance, chores, gifts, other, save, give, spend, note)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), public.orchard_num(e->>'allowance'), public.orchard_num(e->>'chores'), public.orchard_num(e->>'gifts'), public.orchard_num(e->>'other'), public.orchard_num(e->>'save'), public.orchard_num(e->>'give'), public.orchard_num(e->>'spend'), left(e->>'note', 2000)
  from jsonb_array_elements(coalesce(p->'allowance','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_finance_goals where family_id = fid and child_id = cid;
  insert into public.orchard_finance_goals (family_id, child_id, goal_id, name, category, target, weekly, start, status, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'category', 100), public.orchard_num(e->>'target'), public.orchard_num(e->>'weekly'), public.orchard_date(e->>'start'), left(e->>'status', 80), e
  from jsonb_array_elements(coalesce(p->'goals','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_finance_hustle where family_id = fid and child_id = cid;
  insert into public.orchard_finance_hustle (family_id, child_id, hustle_id, what, date, kind, hours, revenue, costs, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'what', 400), public.orchard_date(e->>'date'), left(e->>'type', 100), public.orchard_num(e->>'hours'), public.orchard_num(e->>'revenue'), public.orchard_num(e->>'costs'), e
  from jsonb_array_elements(coalesce(p->'hustle','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_finance_fund where family_id = fid and child_id = cid;
  insert into public.orchard_finance_fund (family_id, child_id, kind, item_id, source, date, amount, note)
  select fid, cid, e->>'kind', left(e->>'id', 60), left(coalesce(e->>'from', e->>'kindOf'), 200), public.orchard_date(e->>'date'), public.orchard_num(coalesce(e->>'amount', e->>'value')), left(e->>'note', 1000)
  from jsonb_array_elements(coalesce(p->'fund','[]')) e where e->>'id' is not null and e->>'kind' in ('contribution','valuation') on conflict do nothing;

  delete from public.orchard_finance_audit where family_id = fid and child_id = cid;
  insert into public.orchard_finance_audit (family_id, child_id, audit_id, item, amount, class, value, why)
  select fid, cid, left(e->>'id', 60), left(e->>'item', 300), public.orchard_num(e->>'amount'), left(e->>'cls', 40), public.orchard_num(e->>'value'), left(e->>'why', 1000)
  from jsonb_array_elements(coalesce(p->'audit','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_finance_entries where family_id = fid and child_id = cid;
  insert into public.orchard_finance_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_finance(jsonb) from public, anon;
grant execute on function public.orchard_sync_finance(jsonb) to authenticated;

create or replace function public.orchard_finance_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'allowance', (select jsonb_build_object('weeks', count(*), 'earned', coalesce(sum(coalesce(allowance,0) + coalesce(chores,0) + coalesce(gifts,0) + coalesce(other,0)), 0), 'saved', coalesce(sum(save), 0), 'given', coalesce(sum(give), 0), 'spent', coalesce(sum(spend), 0)) from public.orchard_finance_allowance where family_id = (select family_id from fam) and child_id = p_child),
    'goals', (select jsonb_build_object('count', count(*), 'active', count(*) filter (where status = 'Active'), 'target', coalesce(sum(target) filter (where status = 'Active'), 0)) from public.orchard_finance_goals where family_id = (select family_id from fam) and child_id = p_child),
    'hustle', (select jsonb_build_object('sessions', count(*), 'hours', coalesce(sum(hours), 0), 'revenue', coalesce(sum(revenue), 0), 'profit', coalesce(sum(coalesce(revenue,0) - coalesce(costs,0)), 0)) from public.orchard_finance_hustle where family_id = (select family_id from fam) and child_id = p_child),
    'fund', (select jsonb_build_object('contributions', coalesce(sum(amount) filter (where kind = 'contribution'), 0), 'count', count(*) filter (where kind = 'contribution'),
        'value', (select amount from public.orchard_finance_fund where family_id = (select family_id from fam) and child_id = p_child and kind = 'valuation' order by date desc nulls last limit 1)) from public.orchard_finance_fund where family_id = (select family_id from fam) and child_id = p_child),
    'audit', (select jsonb_build_object('items', count(*), 'wants', coalesce(sum(amount) filter (where class = 'Want'), 0), 'needs', coalesce(sum(amount) filter (where class = 'Need'), 0)) from public.orchard_finance_audit where family_id = (select family_id from fam) and child_id = p_child))
$$;
revoke all on function public.orchard_finance_overview(text) from public, anon;
grant execute on function public.orchard_finance_overview(text) to authenticated;
