-- Server-enforced monthly limits apply to videos, not other post types.

create or replace function public.can_creator_publish(p_user uuid default auth.uid())
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_plan text;
  v_quota integer;
  v_count integer;
begin
  select plan_id into v_plan
  from public.creator_subscriptions
  where user_id=p_user and status='active' and ends_at>now()
  order by ends_at desc limit 1;

  if v_plan='creator_plus' then v_quota:=30;
  elsif v_plan='creator' then v_quota:=15;
  else v_quota:=0;
  end if;

  select count(*) into v_count
  from public.posts
  where creator_id=p_user
    and content_type='video'
    and created_at>=date_trunc('month',now())
    and status<>'deleted';

  return jsonb_build_object(
    'plan',v_plan,
    'quota',v_quota,
    'used',v_count,
    'remaining',greatest(v_quota-v_count,0),
    'allowed',v_quota>0 and v_count<v_quota
  );
end; $$;

create or replace function public.enforce_creator_video_quota()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
declare
  v_quota jsonb;
begin
  if new.status<>'published' or new.content_type<>'video' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.creator_id::text));
  v_quota:=public.can_creator_publish(new.creator_id);

  if coalesce((v_quota->>'allowed')::boolean,false)
      or (tg_op='UPDATE' and old.content_type='video' and old.status='published') then
    return new;
  end if;

  raise exception 'CREATOR_VIDEO_QUOTA_REACHED'
    using errcode='P0001';
end; $$;

drop trigger if exists creator_video_quota_guard on public.posts;
create trigger creator_video_quota_guard
before insert or update of content_type,status,creator_id on public.posts
for each row execute function public.enforce_creator_video_quota();
