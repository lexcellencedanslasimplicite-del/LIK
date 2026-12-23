-- Public creator profile counters and posts.

create or replace function public.get_public_creator_stats(p_creator uuid)
returns table(
  follower_count bigint,
  published_posts bigint,
  likes_received bigint,
  comments_received bigint,
  video_count bigint,
  photo_count bigint,
  music_count bigint,
  text_count bigint
)
language sql
stable
security definer
set search_path=public
as $$
  select
    (select count(*) from public.follows f where f.creator_id=p.id),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published'),
    (select count(*) from public.likes l join public.posts post on post.id=l.post_id where post.creator_id=p.id and post.status='published' and l.active=true),
    (select count(*) from public.comments c join public.posts post on post.id=c.post_id where post.creator_id=p.id and post.status='published'),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published' and post.content_type='video'),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published' and post.content_type='photo'),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published' and post.content_type='music'),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published' and post.content_type='text')
  from public.profiles p
  where p.id=p_creator
    and p.status='active'
    and exists(select 1 from public.user_roles role where role.user_id=p.id and role.role='creator')
    and exists(
      select 1
      from public.creator_subscriptions subscription
      where subscription.user_id=p.id
        and subscription.status='active'
        and subscription.ends_at>now()
    )
$$;

create or replace function public.get_public_creator_posts(
  p_creator uuid,
  p_content_type text default null,
  p_limit integer default 30,
  p_offset integer default 0
)
returns table(
  post_id uuid,
  title text,
  body text,
  content_type text,
  category text,
  created_at timestamptz,
  storage_path text,
  mime_type text,
  likes_count bigint,
  comments_count bigint
)
language sql
stable
security definer
set search_path=public
as $$
  select
    post.id,
    post.title,
    post.body,
    post.content_type,
    post.category,
    post.created_at,
    media.storage_path,
    media.mime_type,
    (select count(*) from public.likes l where l.post_id=post.id and l.active=true),
    (select count(*) from public.comments c where c.post_id=post.id)
  from public.posts post
  join public.profiles profile on profile.id=post.creator_id
  join public.user_roles role on role.user_id=profile.id and role.role='creator'
  left join lateral (
    select item.storage_path,item.mime_type
    from public.post_media item
    where item.post_id=post.id and item.thumbnail=false
    order by item.created_at
    limit 1
  ) media on true
  where post.creator_id=p_creator
    and post.status='published'
    and profile.status='active'
    and exists(
      select 1
      from public.creator_subscriptions subscription
      where subscription.user_id=profile.id
        and subscription.status='active'
        and subscription.ends_at>now()
    )
    and (p_content_type is null or post.content_type=p_content_type)
    and (p_content_type is null or p_content_type in ('text','photo','video','music'))
  order by post.created_at desc
  limit least(greatest(coalesce(p_limit,30),1),60)
  offset greatest(coalesce(p_offset,0),0)
$$;

grant execute on function public.get_public_creator_stats(uuid) to anon,authenticated;
grant execute on function public.get_public_creator_posts(uuid,text,integer,integer) to anon,authenticated;
