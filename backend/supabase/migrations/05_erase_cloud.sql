create or replace function public.orchard_erase_cloud(p_delete_account boolean default false) returns void
language plpgsql security definer set search_path = public, auth as $$
declare fid uuid; others int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select family_id into fid from public.orchard_members where user_id = auth.uid() limit 1;
  if fid is not null then
    select count(*) into others from public.orchard_members where family_id = fid and user_id <> auth.uid() and role = 'parent';
    if others = 0 then
      delete from public.orchard_snapshots where family_id = fid;
      delete from public.orchard_shares where family_id = fid;
      delete from public.orchard_invites where family_id = fid;
      delete from public.orchard_goal_state where family_id = fid;
      delete from public.orchard_members where family_id = fid;
    elsif p_delete_account then
      delete from public.orchard_members where user_id = auth.uid();
    else
      raise exception 'Another parent shares this family. Remove them first, or delete only your account.';
    end if;
  end if;
  if p_delete_account then delete from auth.users where id = auth.uid(); end if;
end $$;
revoke all on function public.orchard_erase_cloud(boolean) from public, anon;
grant execute on function public.orchard_erase_cloud(boolean) to authenticated;
