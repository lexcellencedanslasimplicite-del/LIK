-- Limit trigger and quota helper functions to database-owned execution paths.
create or replace function public.setting_int(p_key text)
returns bigint
language sql
stable
set search_path=public
as $$
  select coalesce((value_json->>'value')::bigint,0)
  from public.platform_settings
  where key=p_key
$$;

create or replace function public.prevent_wallet_mutation()
returns trigger
language plpgsql
set search_path=pg_catalog
as $$
begin
  raise exception 'Direct wallet mutations are forbidden';
end; $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.record_profile_avatar_change() from public, anon, authenticated;
revoke execute on function public.enforce_creator_video_quota() from public, anon, authenticated;
revoke execute on function public.can_creator_publish(uuid) from public, anon, authenticated;
