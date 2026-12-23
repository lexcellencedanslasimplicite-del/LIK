drop trigger if exists creator_video_quota_guard on public.posts;
drop function if exists public.enforce_creator_video_quota();
drop function if exists public.can_creator_publish(uuid);

create function public.can_creator_publish(
  p_user uuid default auth.uid(),
  p_exclude_post uuid default null
)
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
    and created_at>=date_trunc('month',now())
    and status<>'deleted'
    and (p_exclude_post is null or id<>p_exclude_post);

  return jsonb_build_object(
    'plan',v_plan,
    'quota',v_quota,
    'used',v_count,
    'remaining',greatest(v_quota-v_count,0),
    'allowed',v_quota>0 and v_count<v_quota
  );
end;
$$;

create function public.enforce_creator_publication_quota()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
declare
  v_quota jsonb;
begin
  if new.status<>'published' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.creator_id::text));
  v_quota:=public.can_creator_publish(new.creator_id,new.id);

  if coalesce((v_quota->>'allowed')::boolean,false) then
    return new;
  end if;

  raise exception 'CREATOR_PUBLICATION_QUOTA_REACHED'
    using errcode='P0001';
end;
$$;

create trigger creator_publication_quota_guard
before insert or update of content_type,status,creator_id,created_at on public.posts
for each row execute function public.enforce_creator_publication_quota();

revoke execute on function public.can_creator_publish(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.enforce_creator_publication_quota() from public, anon, authenticated;

create or replace function public.toggle_like(p_post uuid,p_request uuid)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_user uuid:=auth.uid();
  v_creator uuid;
  v_like_active boolean;
  v_amount bigint:=public.setting_int('like_price');
  v_creator_amount bigint;
  v_balance bigint;
  v_creator_balance bigint;
  v_key text:='like:'||p_request||':'||v_user||':'||p_post;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_request is null then raise exception 'Idempotency key required'; end if;

  select creator_id into v_creator
  from public.posts
  where id=p_post and status='published';
  if v_creator is null then raise exception 'Post not found'; end if;

  if exists(select 1 from public.wallet_transactions where idempotency_key=v_key) then
    return jsonb_build_object('liked',true,'already_processed',true);
  end if;

  perform wallet.user_id
  from public.wallets wallet
  where wallet.user_id in (v_user,v_creator)
  order by wallet.user_id
  for update;

  select available_balance into v_balance
  from public.wallets where user_id=v_user;
  if v_balance is null then raise exception 'Wallet not found'; end if;

  select active into v_like_active
  from public.likes
  where post_id=p_post and user_id=v_user
  for update;

  if coalesce(v_like_active,false) then
    return jsonb_build_object('liked',true,'already_liked',true);
  end if;
  if v_balance<v_amount then raise exception 'INSUFFICIENT_BALANCE'; end;

  v_creator_amount:=v_amount*public.setting_int('creator_share_bps')/10000;
  update public.wallets
    set balance=balance-v_amount,available_balance=available_balance-v_amount,updated_at=now()
    where user_id=v_user;
  insert into public.wallet_transactions(
    wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after
  ) values(
    v_user,'debit',v_amount,'like_purchase','post',p_post,v_key,
    (select available_balance from public.wallets where user_id=v_user)
  );

  select creator_available_millieme into v_creator_balance
  from public.wallets where user_id=v_creator;
  if v_creator_balance is null then raise exception 'Creator wallet not found'; end if;
  update public.wallets
    set creator_available_millieme=creator_available_millieme+v_creator_amount,
        balance=balance+v_creator_amount,
        updated_at=now()
    where user_id=v_creator;
  insert into public.wallet_transactions(
    wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after
  ) values(
    v_creator,'credit',v_creator_amount,'creator_like_revenue','post',p_post,
    'creator:'||v_key,
    (select creator_available_millieme from public.wallets where user_id=v_creator)
  );
  insert into public.platform_accounting_entries(
    entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata
  ) values(
    'creator_like_revenue',v_creator_amount,v_creator,v_user,'post',p_post::text,
    'creator-revenue:'||p_request||':'||v_user||':'||p_post,
    jsonb_build_object('gross',v_amount,'creator_share',v_creator_amount)
  );
  insert into public.platform_accounting_entries(
    entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata
  ) values(
    'likora_like_commission',v_amount-v_creator_amount,v_creator,v_user,'post',p_post::text,
    'commission:'||p_request||':'||v_user||':'||p_post,
    jsonb_build_object('gross',v_amount)
  );

  insert into public.likes(post_id,user_id,active)
  values(p_post,v_user,true)
  on conflict(post_id,user_id) do update set active=true,created_at=now();

  return jsonb_build_object('liked',true,'charged',v_amount);
end;
$$;

drop policy if exists likes_user on public.likes;
create policy likes_owner_select on public.likes
for select using(user_id=auth.uid() or public.is_admin());

drop policy if exists comments_user on public.comments;
create policy comments_owner_select on public.comments
for select using(user_id=auth.uid() or public.is_admin());

create or replace function public.get_feed_posts(p_limit integer default 30)
returns table(
  id uuid,
  creator_id uuid,
  creator_name text,
  creator_avatar_url text,
  content_type text,
  title text,
  body text,
  category text,
  created_at timestamptz,
  storage_path text,
  mime_type text,
  likes_count bigint,
  comments_count bigint,
  liked_by_me boolean
)
language sql
stable
security definer
set search_path=public
as $$
  select
    post.id,
    post.creator_id,
    profile.full_name,
    profile.avatar_url,
    post.content_type,
    post.title,
    post.body,
    post.category,
    post.created_at,
    media.storage_path,
    media.mime_type,
    (select count(*) from public.likes like_row where like_row.post_id=post.id and like_row.active),
    (select count(*) from public.comments comment_row where comment_row.post_id=post.id),
    exists(
      select 1 from public.likes own_like
      where own_like.post_id=post.id and own_like.user_id=auth.uid() and own_like.active
    )
  from public.posts post
  join public.profiles profile on profile.id=post.creator_id
  join public.user_roles account_role on account_role.user_id=profile.id and account_role.role='creator'
  left join lateral (
    select item.storage_path,item.mime_type
    from public.post_media item
    where item.post_id=post.id and item.thumbnail=false
    order by item.created_at
    limit 1
  ) media on true
  where post.status='published'
    and profile.status='active'
    and exists(
      select 1 from public.creator_subscriptions subscription
      where subscription.user_id=profile.id
        and subscription.status='active'
        and subscription.ends_at>now()
    )
  order by post.created_at desc
  limit least(greatest(coalesce(p_limit,30),1),60)
$$;

create or replace function public.get_post_comments(p_post uuid,p_limit integer default 100)
returns table(
  comment_id uuid,
  user_id uuid,
  author_name text,
  author_avatar_url text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path=public
as $$
  select
    latest.id,
    latest.user_id,
    profile.full_name,
    profile.avatar_url,
    latest.body,
    latest.created_at
  from (
    select comment_row.id,comment_row.user_id,comment_row.body,comment_row.created_at
    from public.comments comment_row
    where comment_row.post_id=p_post
      and exists(select 1 from public.posts post where post.id=p_post and post.status='published')
    order by comment_row.created_at desc
    limit least(greatest(coalesce(p_limit,100),1),200)
  ) latest
  join public.profiles profile on profile.id=latest.user_id
  order by latest.created_at
$$;

revoke execute on function public.get_feed_posts(integer) from public, anon;
grant execute on function public.get_feed_posts(integer) to authenticated;
revoke execute on function public.get_post_comments(uuid,integer) from public, anon;
grant execute on function public.get_post_comments(uuid,integer) to authenticated;
