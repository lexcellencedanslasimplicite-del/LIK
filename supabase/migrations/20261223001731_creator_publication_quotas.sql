-- Creator publication quotas and creator revenue withdrawals.

update public.subscription_plans
set quota_publications=15
where id='creator';

update public.subscription_plans
set quota_publications=30
where id='creator_plus';

create or replace function public.request_withdrawal(p_request uuid,p_amount bigint)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  v_user uuid := auth.uid();
  v_available bigint;
  v_min bigint := 10000000;
  v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end;
  select creator_available_millieme
    into v_available
    from public.wallets
    where user_id=v_user
    for update;

  if v_available is null then raise exception 'Wallet not found'; end;
  if p_amount < v_min then raise exception 'WITHDRAWAL_BELOW_MINIMUM'; end;
  if v_available < p_amount then raise exception 'INSUFFICIENT_BALANCE'; end;

  insert into public.withdrawal_requests(id,creator_id,amount,status)
  values(p_request,v_user,p_amount,'pending')
  on conflict(id) do update set amount=excluded.amount
  returning id into v_id;

  update public.wallets
  set creator_available_millieme=creator_available_millieme-p_amount,
      creator_blocked_millieme=creator_blocked_millieme+p_amount,
      blocked_balance=blocked_balance+p_amount,
      updated_at=now()
  where user_id=v_user;

  insert into public.wallet_transactions(
    wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after
  ) values (
    v_user,'block',p_amount,'withdrawal_block','withdrawal',v_id,
    'withdraw-block:'||v_id,
    (select creator_available_millieme from public.wallets where user_id=v_user)
  );
  return v_id;
end; $$;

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
  end;

  select count(*) into v_count
  from public.posts
  where creator_id=p_user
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
