create table if not exists public.profile_avatar_history (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  avatar_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists profile_avatar_history_profile_created_idx
  on public.profile_avatar_history(profile_id,created_at desc);

alter table public.profile_avatar_history enable row level security;

drop policy if exists profile_avatar_history_owner_select on public.profile_avatar_history;
create policy profile_avatar_history_owner_select
  on public.profile_avatar_history for select
  using(profile_id=auth.uid() or public.is_admin());

drop policy if exists profile_avatar_history_owner_insert on public.profile_avatar_history;
create policy profile_avatar_history_owner_insert
  on public.profile_avatar_history for insert
  with check(profile_id=auth.uid() or public.is_admin());

create or replace function public.record_profile_avatar_change()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
begin
  if new.avatar_url is not null
     and (old.avatar_url is null or new.avatar_url<>old.avatar_url) then
    insert into public.profile_avatar_history(profile_id,avatar_url)
    values(new.id,new.avatar_url);
  end;
  return new;
end; $$;

drop trigger if exists profiles_avatar_history on public.profiles;
create trigger profiles_avatar_history
  after update of avatar_url on public.profiles
  for each row execute function public.record_profile_avatar_change();

drop policy if exists post_media_owner_upload on storage.objects;
create policy post_media_owner_upload
  on storage.objects for insert
  with check(
    bucket_id='post-media'
    and auth.role()='authenticated'
    and (
      ((storage.foldername(name))[1]='avatars' and (storage.foldername(name))[2]=auth.uid()::text)
      or ((storage.foldername(name))[1]='posts' and (storage.foldername(name))[2]=auth.uid()::text)
      or ((storage.foldername(name))[1]='visuals' and public.is_admin())
    )
  );
