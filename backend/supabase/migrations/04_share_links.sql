create table if not exists public.orchard_shares (
  token text primary key,
  family_id uuid not null,
  created_by uuid not null,
  title text not null,
  html text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked boolean not null default false,
  views int not null default 0
);
alter table public.orchard_shares enable row level security;
revoke all on public.orchard_shares from anon, authenticated;

create or replace function public.orchard_create_share(p_title text, p_html text, p_days int default 7) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare fid uuid; t text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a signed-in parent can share a report'; end if;
  if length(p_html) > 3000000 then raise exception 'This report is too large to share. Remove some sections and try again.'; end if;
  if (select count(*) from public.orchard_shares where family_id = fid and not revoked and expires_at > now()) >= 20 then raise exception 'Too many active share links. Cancel some first.'; end if;
  t := encode(gen_random_bytes(18), 'hex');
  insert into public.orchard_shares (token, family_id, created_by, title, html, expires_at) values (t, fid, auth.uid(), left(coalesce(p_title, 'Report'), 120), p_html, now() + make_interval(days => greatest(1, least(coalesce(p_days, 7), 30))));
  return t;
end $$;

create or replace function public.orchard_get_share(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.orchard_shares;
begin
  select * into s from public.orchard_shares where token = p_token and not revoked and expires_at > now();
  if not found then return null; end if;
  update public.orchard_shares set views = views + 1 where token = p_token;
  return jsonb_build_object('title', s.title, 'html', s.html, 'expires_at', s.expires_at);
end $$;

create or replace function public.orchard_list_shares() returns jsonb
language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('token', token, 'title', title, 'created_at', created_at, 'expires_at', expires_at, 'views', views) order by created_at desc), '[]'::jsonb)
  from public.orchard_shares where family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) and not revoked and expires_at > now() $$;

create or replace function public.orchard_revoke_share(p_token text) returns void
language sql security definer set search_path = public as $$
  update public.orchard_shares set revoked = true, html = '' where token = p_token and family_id in (select family_id from public.orchard_members where user_id = auth.uid() and role = 'parent') $$;

revoke all on function public.orchard_create_share(text,text,int), public.orchard_list_shares(), public.orchard_revoke_share(text) from public, anon;
grant execute on function public.orchard_create_share(text,text,int), public.orchard_list_shares(), public.orchard_revoke_share(text) to authenticated;
revoke all on function public.orchard_get_share(text) from public;
grant execute on function public.orchard_get_share(text) to anon, authenticated;
