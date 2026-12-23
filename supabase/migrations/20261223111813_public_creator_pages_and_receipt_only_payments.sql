-- Public creator profile RPCs and receipt-only manual payment support.

insert into public.platform_settings(key,value_json) values
  ('mtn_number','{"value":"06 587 80 29"}'),
  ('airtel_number','{"value":"05 325 93 84"}'),
  ('whatsapp_number','{"value":"05 325 93 84"}')
on conflict(key) do update
set value_json=excluded.value_json,updated_at=now();

create or replace function public.submit_wallet_recharge(
  p_request uuid,
  p_amount bigint,
  p_provider text,
  p_transaction_number text,
  p_proof_path text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  v_user uuid:=auth.uid();
  v_min bigint:=public.setting_int('minimum_recharge');
  v_request uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_amount<v_min then raise exception 'RECHARGE_BELOW_MINIMUM'; end if;
  if p_provider not in ('MTN','AIRTEL') then raise exception 'Invalid payment provider'; end if;
  if p_proof_path is null or btrim(p_proof_path)='' then raise exception 'Payment proof required'; end if;
  if p_idempotency_key is null or btrim(p_idempotency_key)='' then raise exception 'Idempotency key required'; end if;

  select id into v_request from public.payment_requests where idempotency_key=p_idempotency_key limit 1;
  if v_request is not null then return v_request; end if;

  insert into public.payment_requests(
    id,user_id,kind,amount,provider,transaction_number,proof_path,status,idempotency_key
  ) values (
    p_request,v_user,'wallet_recharge',p_amount,p_provider,nullif(btrim(p_transaction_number),''),
    btrim(p_proof_path),'pending',p_idempotency_key
  ) returning id into v_request;

  return v_request;
end;
$$;

create or replace function public.get_public_creators(p_username text default null)
returns table(
  creator_id uuid,
  full_name text,
  username text,
  avatar_url text,
  bio text,
  category text,
  follower_count bigint,
  published_posts bigint,
  plan_id text
)
language sql
stable
security definer
set search_path=public
as $$
  select
    p.id,
    coalesce(p.full_name,'Créateur LIKORA'),
    coalesce(p.username,''),
    p.avatar_url,
    p.bio,
    coalesce(category.category,'Créateur'),
    (select count(*) from public.follows f where f.creator_id=p.id),
    (select count(*) from public.posts post where post.creator_id=p.id and post.status='published'),
    subscription.plan_id
  from public.profiles p
  join public.user_roles role on role.user_id=p.id and role.role='creator'
  join lateral (
    select cs.plan_id
    from public.creator_subscriptions cs
    where cs.user_id=p.id and cs.status='active' and cs.ends_at>now()
    order by cs.ends_at desc
    limit 1
  ) subscription on true
  left join lateral (
    select nullif(btrim(post.category),'') as category
    from public.posts post
    where post.creator_id=p.id and post.status='published'
    order by post.created_at desc
    limit 1
  ) category on true
  where p.status='active'
    and (p_username is null or p.username=p_username or p.id::text=p_username)
  order by p.created_at desc
$$;

grant execute on function public.get_public_creators(text) to anon,authenticated;
