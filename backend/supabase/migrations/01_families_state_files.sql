alter table public.orchard_goal_state add column if not exists updated_at timestamptz not null default now();
alter table public.orchard_goal_state add column if not exists updated_by uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.orchard_goal_state'::regclass and contype in ('p','u')) then
    alter table public.orchard_goal_state add constraint orchard_goal_state_family_key unique (family_id);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.orchard_members'::regclass and contype in ('p','u')) then
    alter table public.orchard_members add constraint orchard_members_pk primary key (user_id, family_id);
  end if;
end $$;

create or replace function public.orchard_is_member(fid uuid) returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from public.orchard_members m where m.family_id = fid and m.user_id = auth.uid()) $$;

create or replace function public.orchard_create_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select family_id into fid from public.orchard_members where user_id = auth.uid() order by family_id limit 1;
  if fid is null then
    fid := gen_random_uuid();
    insert into public.orchard_members (user_id, family_id, role) values (auth.uid(), fid, 'parent');
  end if;
  return fid;
end $$;
revoke all on function public.orchard_create_family() from public, anon;
grant execute on function public.orchard_create_family() to authenticated;
revoke all on function public.orchard_is_member(uuid) from public, anon;
grant execute on function public.orchard_is_member(uuid) to authenticated;

drop policy if exists members_select on public.orchard_members;
create policy members_select on public.orchard_members for select to authenticated using (user_id = auth.uid());
drop policy if exists state_select on public.orchard_goal_state;
drop policy if exists state_insert on public.orchard_goal_state;
drop policy if exists state_update on public.orchard_goal_state;
create policy state_select on public.orchard_goal_state for select to authenticated using (public.orchard_is_member(family_id));
create policy state_insert on public.orchard_goal_state for insert to authenticated with check (public.orchard_is_member(family_id));
create policy state_update on public.orchard_goal_state for update to authenticated using (public.orchard_is_member(family_id)) with check (public.orchard_is_member(family_id));

insert into storage.buckets (id, name, public, file_size_limit) values ('orchard-files', 'orchard-files', false, 15728640) on conflict (id) do nothing;
drop policy if exists files_select on storage.objects;
create policy files_select on storage.objects for select to authenticated using (bucket_id = 'orchard-files' and public.orchard_is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists files_insert on storage.objects;
create policy files_insert on storage.objects for insert to authenticated with check (bucket_id = 'orchard-files' and public.orchard_is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists files_update on storage.objects;
create policy files_update on storage.objects for update to authenticated using (bucket_id = 'orchard-files' and public.orchard_is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists files_delete on storage.objects;
create policy files_delete on storage.objects for delete to authenticated using (bucket_id = 'orchard-files' and public.orchard_is_member(((storage.foldername(name))[1])::uuid));
