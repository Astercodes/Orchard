create table if not exists public.orchard_invites (
  code text primary key,
  family_id uuid not null,
  email text,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid,
  used_at timestamptz
);
alter table public.orchard_invites enable row level security;

create or replace function public.orchard_my_family() returns uuid
language sql security definer stable set search_path = public as
$$ select family_id from public.orchard_members where user_id = auth.uid() order by family_id limit 1 $$;

create or replace function public.orchard_create_invite(p_email text default null) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare fid uuid; c text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent can invite'; end if;
  if (select count(*) from public.orchard_invites where family_id = fid and used_at is null and expires_at > now()) >= 10 then raise exception 'too many open invites; revoke one first'; end if;
  c := encode(gen_random_bytes(7), 'hex');
  insert into public.orchard_invites (code, family_id, email, created_by) values (c, fid, nullif(lower(trim(p_email)), ''), auth.uid());
  return c;
end $$;

create or replace function public.orchard_list_family() returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare fid uuid;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() limit 1;
  if fid is null then return jsonb_build_object('members', '[]'::jsonb, 'invites', '[]'::jsonb); end if;
  return jsonb_build_object(
    'members', coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'email', u.email, 'role', m.role, 'me', m.user_id = auth.uid())) from public.orchard_members m join auth.users u on u.id = m.user_id where m.family_id = fid), '[]'::jsonb),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('code', i.code, 'email', i.email, 'expires_at', i.expires_at) order by i.created_at desc) from public.orchard_invites i where i.family_id = fid and i.used_at is null and i.expires_at > now()), '[]'::jsonb));
end $$;

create or replace function public.orchard_revoke_invite(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.orchard_invites where code = p_code and family_id in (select family_id from public.orchard_members where user_id = auth.uid() and role = 'parent');
end $$;

create or replace function public.orchard_remove_member(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent can remove someone'; end if;
  if p_user = auth.uid() then raise exception 'you cannot remove yourself here'; end if;
  delete from public.orchard_members where family_id = fid and user_id = p_user;
end $$;

create or replace function public.orchard_accept_invite(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.orchard_invites; mine uuid; em text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into inv from public.orchard_invites where code = lower(trim(p_code)) for update;
  if not found or inv.used_at is not null or inv.expires_at < now() then raise exception 'This invite is not valid or has expired'; end if;
  select lower(email) into em from auth.users where id = auth.uid();
  if inv.email is not null and inv.email <> em then raise exception 'This invite was made for a different email address'; end if;
  if exists (select 1 from public.orchard_members where user_id = auth.uid() and family_id = inv.family_id) then return inv.family_id; end if;
  select family_id into mine from public.orchard_members where user_id = auth.uid() limit 1;
  if mine is not null then
    if exists (select 1 from public.orchard_goal_state where family_id = mine and jsonb_array_length(coalesce(state->'children', '[]'::jsonb)) > 0) then
      raise exception 'Your account already holds its own family data. Sign in with a new account to join this family.';
    end if;
    delete from public.orchard_members where user_id = auth.uid() and family_id = mine;
  end if;
  insert into public.orchard_members (user_id, family_id, role) values (auth.uid(), inv.family_id, 'parent');
  update public.orchard_invites set used_by = auth.uid(), used_at = now() where code = inv.code;
  return inv.family_id;
end $$;

do $$ declare f text; begin
  foreach f in array array['orchard_my_family()','orchard_create_invite(text)','orchard_list_family()','orchard_revoke_invite(text)','orchard_remove_member(uuid)','orchard_accept_invite(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop; end $$;
