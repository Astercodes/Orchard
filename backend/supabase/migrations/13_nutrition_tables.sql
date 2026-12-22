-- Module 7: Nutrition & Growth Center in its own tables.
create table if not exists public.orchard_nutrition_profile (family_id uuid not null, child_id text not null, detail jsonb, primary key (family_id, child_id));
create table if not exists public.orchard_nutrition_growth (
  family_id uuid not null, child_id text not null, measurement_id text not null, date date, height_cm numeric, weight_kg numeric, head_cm numeric, setting text, notes text, primary key (family_id, child_id, measurement_id));
create table if not exists public.orchard_nutrition_foods (
  family_id uuid not null, child_id text not null, food_id text not null, food text, food_group text, stage text, allergen text, date date, form text, acceptance text, reaction text, times int, primary key (family_id, child_id, food_id));
create table if not exists public.orchard_nutrition_allergens (
  family_id uuid not null, child_id text not null, source text not null check (source in ('introduction','intolerance')), allergen_id text not null, allergen text, kind text, severity text, epi text, date date, cleared text, detail jsonb,
  primary key (family_id, child_id, source, allergen_id));
create table if not exists public.orchard_nutrition_reactions (
  family_id uuid not null, child_id text not null, source text not null check (source in ('introduction','intolerance')), reaction_id text not null, food text, date date, severity text, detail jsonb,
  primary key (family_id, child_id, source, reaction_id));
create table if not exists public.orchard_nutrition_recipes (
  family_id uuid not null, child_id text not null, recipe_id text not null, name text, category text, meal text, stars numeric, prep int, cook int, made int, detail jsonb, primary key (family_id, child_id, recipe_id));
create table if not exists public.orchard_nutrition_supplements (
  family_id uuid not null, child_id text not null, supplement_id text not null, name text, dose text, timing text, source text, review date, why text, primary key (family_id, child_id, supplement_id));
create table if not exists public.orchard_nutrition_supplement_costs (
  family_id uuid not null, child_id text not null, cost_id text not null, name text, date date, cost numeric, doses numeric, brand text, shop text, primary key (family_id, child_id, cost_id));
create table if not exists public.orchard_nutrition_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb, primary key (family_id, child_id, journal, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_nutrition_profile','orchard_nutrition_growth','orchard_nutrition_foods','orchard_nutrition_allergens','orchard_nutrition_reactions','orchard_nutrition_recipes','orchard_nutrition_supplements','orchard_nutrition_supplement_costs','orchard_nutrition_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_nutrition(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_nutrition_profile where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_profile values (fid, cid, p->'profile');
  delete from public.orchard_nutrition_growth where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_growth (family_id, child_id, measurement_id, date, height_cm, weight_kg, head_cm, setting, notes)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), public.orchard_num(e->>'height'), public.orchard_num(e->>'weight'), public.orchard_num(e->>'head'), left(e->>'setting', 80), left(e->>'notes', 1000)
  from jsonb_array_elements(coalesce(p->'growth','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_nutrition_foods where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_foods (family_id, child_id, food_id, food, food_group, stage, allergen, date, form, acceptance, reaction, times)
  select fid, cid, left(e->>'id', 60), left(e->>'food', 200), left(e->>'group', 80), left(e->>'stage', 80), left(e->>'allergen', 80), public.orchard_date(e->>'date'), left(e->>'form', 80), left(e->>'acc', 80), left(e->>'react', 120), public.orchard_num(e->>'times')::int
  from jsonb_array_elements(coalesce(p->'foods','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_nutrition_allergens where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_allergens (family_id, child_id, source, allergen_id, allergen, kind, severity, epi, date, cleared, detail)
  select fid, cid, e->>'source', left(e->>'id', 60), left(e->>'allergen', 200), left(e->>'kind', 80), left(e->>'sev', 60), left(e->>'epi', 60), public.orchard_date(e->>'date'), left(e->>'clear', 80), e
  from jsonb_array_elements(coalesce(p->'allergens','[]')) e where e->>'id' is not null and e->>'source' in ('introduction','intolerance') on conflict do nothing;
  delete from public.orchard_nutrition_reactions where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_reactions (family_id, child_id, source, reaction_id, food, date, severity, detail)
  select fid, cid, e->>'source', left(e->>'id', 60), left(e->>'food', 200), public.orchard_date(e->>'date'), left(e->>'sev', 60), e
  from jsonb_array_elements(coalesce(p->'reactions','[]')) e where e->>'id' is not null and e->>'source' in ('introduction','intolerance') on conflict do nothing;
  delete from public.orchard_nutrition_recipes where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_recipes (family_id, child_id, recipe_id, name, category, meal, stars, prep, cook, made, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'cat', 80), left(e->>'meal', 80), public.orchard_num(e->>'stars'), public.orchard_num(e->>'prep')::int, public.orchard_num(e->>'cook')::int, public.orchard_num(e->>'made')::int, e
  from jsonb_array_elements(coalesce(p->'recipes','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_nutrition_supplements where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_supplements (family_id, child_id, supplement_id, name, dose, timing, source, review, why)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), left(e->>'dose', 100), left(e->>'timing', 100), left(e->>'source', 100), public.orchard_date(e->>'review'), left(e->>'why', 1000)
  from jsonb_array_elements(coalesce(p->'supplements','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_nutrition_supplement_costs where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_supplement_costs (family_id, child_id, cost_id, name, date, cost, doses, brand, shop)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), public.orchard_date(e->>'date'), public.orchard_num(e->>'cost'), public.orchard_num(e->>'doses'), left(e->>'brand', 120), left(e->>'where', 120)
  from jsonb_array_elements(coalesce(p->'supplementCosts','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_nutrition_entries where family_id = fid and child_id = cid;
  insert into public.orchard_nutrition_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(e->>'collection', 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_nutrition(jsonb) from public, anon;
grant execute on function public.orchard_sync_nutrition(jsonb) to authenticated;

create or replace function public.orchard_nutrition_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  g as (select date, height_cm, weight_kg from public.orchard_nutrition_growth where family_id = (select family_id from fam) and child_id = p_child and height_cm is not null and weight_kg is not null order by date desc limit 2),
  last as (select * from g limit 1), prev as (select * from g offset 1 limit 1),
  cost as (select coalesce(sum(cost), 0) c from public.orchard_nutrition_supplement_costs where family_id = (select family_id from fam) and child_id = p_child and date >= current_date - 30)
  select jsonb_build_object(
    'latest', (select jsonb_build_object('date', date, 'height', height_cm, 'weight', weight_kg, 'bmi', round((weight_kg / ((height_cm / 100) ^ 2))::numeric, 1)) from last),
    'heightChange', (select round((l.height_cm - p.height_cm)::numeric, 1) from last l, prev p),
    'weightChange', (select round((l.weight_kg - p.weight_kg)::numeric, 1) from last l, prev p),
    'foodsTried', (select count(distinct lower(food)) from public.orchard_nutrition_foods where family_id = (select family_id from fam) and child_id = p_child),
    'allergensCleared', (select count(*) from public.orchard_nutrition_allergens where family_id = (select family_id from fam) and child_id = p_child and source = 'introduction' and coalesce(cleared, '') <> ''),
    'allergensKnown', (select count(*) from public.orchard_nutrition_allergens where family_id = (select family_id from fam) and child_id = p_child and source = 'intolerance'),
    'reactions', (select count(*) from public.orchard_nutrition_reactions where family_id = (select family_id from fam) and child_id = p_child),
    'recipes', (select jsonb_build_object('count', count(*), 'stars', round(avg(stars)::numeric, 1)) from public.orchard_nutrition_recipes where family_id = (select family_id from fam) and child_id = p_child),
    'supplements', (select count(*) from public.orchard_nutrition_supplements where family_id = (select family_id from fam) and child_id = p_child),
    'supplementCost30', (select c from cost))
$$;
revoke all on function public.orchard_nutrition_overview(text) from public, anon;
grant execute on function public.orchard_nutrition_overview(text) to authenticated;
