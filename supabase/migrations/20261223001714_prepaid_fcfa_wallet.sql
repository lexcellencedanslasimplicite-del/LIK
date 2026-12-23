-- LIKORA prepaid FCFA wallet migration.
-- All wallet and revenue values are stored in milli-FCFA (1 FCFA = 1000 units).

alter table public.payment_requests
  add column if not exists idempotency_key text;

create unique index if not exists payment_requests_idempotency_key_uidx
  on public.payment_requests(idempotency_key)
  where idempotency_key is not null;

create unique index if not exists payment_requests_transaction_number_uidx
  on public.payment_requests(transaction_number)
  where transaction_number is not null and btrim(transaction_number) <> '';

alter table public.wallets
  add column if not exists wallet_type text not null default 'user',
  add column if not exists creator_available_millieme bigint not null default 0,
  add column if not exists creator_pending_millieme bigint not null default 0,
  add column if not exists creator_blocked_millieme bigint not null default 0;

alter table public.wallets
  add constraint wallets_creator_values_positive
  check (creator_available_millieme >= 0 and creator_pending_millieme >= 0 and creator_blocked_millieme >= 0);

-- Normalize existing data from the original integer-FCFA schema to milli-FCFA.
update public.wallets
set balance=balance*1000,
    available_balance=available_balance*1000,
    blocked_balance=blocked_balance*1000;

update public.wallet_transactions
set amount=amount*1000,
    balance_after=case when balance_after is null then null else balance_after*1000 end;

update public.payment_requests
set amount=amount*1000;

update public.withdrawal_requests
set amount=amount*1000;

create table if not exists public.platform_accounting_entries (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null,
  amount_millieme bigint not null check(amount_millieme >= 0),
  creator_id uuid references public.profiles(id),
  user_id uuid references public.profiles(id),
  reference_type text,
  reference_id text,
  idempotency_key text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.platform_accounting_entries enable row level security;
drop policy if exists platform_accounting_admin_select on public.platform_accounting_entries;
create policy platform_accounting_admin_select
  on public.platform_accounting_entries for select using(public.is_admin());

insert into public.platform_settings(key,value_json) values
  ('account_activation_fee', '{"value":500000}'),
  ('like_price', '{"value":25000}'),
  ('comment_price', '{"value":10000}'),
  ('creator_share_bps', '{"value":9000}'),
  ('minimum_recharge', '{"value":500000}'),
  ('minimum_withdrawal', '{"value":10000000}')
on conflict (key) do update set value_json=excluded.value_json, updated_at=now();

drop trigger if exists wallets_no_direct_update on public.wallets;
drop trigger if exists wallet_transactions_immutable on public.wallet_transactions;

create trigger wallet_transactions_immutable_delete
  before update or delete on public.wallet_transactions
  for each row execute function public.prevent_wallet_mutation();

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
  v_user uuid := auth.uid();
  v_min bigint := public.setting_int('minimum_recharge');
  v_request uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end;
  if p_amount < v_min then raise exception 'RECHARGE_BELOW_MINIMUM'; end;
  if p_provider not in ('MTN','AIRTEL') then raise exception 'Invalid payment provider'; end;
  if p_transaction_number is null or btrim(p_transaction_number)='' then raise exception 'Transaction number required'; end;
  if p_proof_path is null or btrim(p_proof_path)='' then raise exception 'Payment proof required'; end;

  if p_idempotency_key is not null then
    select id into v_request from public.payment_requests where idempotency_key=p_idempotency_key limit 1;
    if v_request is not null then return v_request; end;
  end;

  begin
    insert into public.payment_requests(
      id,user_id,kind,amount,provider,transaction_number,proof_path,status,idempotency_key
    ) values (
      p_request,v_user,'wallet_recharge',p_amount,p_provider,btrim(p_transaction_number),p_proof_path,'pending',coalesce(p_idempotency_key,p_request::text)
    ) returning id into v_request;
  exception when unique_violation then
    select id into v_request
      from public.payment_requests
      where transaction_number=btrim(p_transaction_number) or idempotency_key=coalesce(p_idempotency_key,p_request::text)
      limit 1;
  end;
  return v_request;
end; $$;

create or replace function public.toggle_like(p_post uuid,p_request uuid)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_user uuid := auth.uid();
  v_creator uuid;
  v_like_active boolean;
  v_amount bigint := public.setting_int('like_price');
  v_creator_amount bigint;
  v_balance bigint;
  v_creator_balance bigint;
  v_action text;
begin
  if v_user is null then raise exception 'Authentication required'; end;
  select creator_id into v_creator from public.posts where id=p_post;
  if v_creator is null then raise exception 'Post not found'; end;

  select active into v_like_active
    from public.likes
    where post_id=p_post and user_id=v_user
    for update;

  if coalesce(v_like_active,false) then
    v_action := 'refund-user:like:'||p_request||':'||v_user||':'||p_post;
    if exists(select 1 from public.wallet_transactions where idempotency_key=v_action) then
      return jsonb_build_object('liked',false,'already_processed',true);
    end;
    select available_balance into v_balance from public.wallets where user_id=v_user for update;
    select creator_available_millieme into v_creator_balance from public.wallets where user_id=v_creator for update;
    v_creator_amount := (v_amount * public.setting_int('creator_share_bps') / 10000);
    if v_creator_balance is null or v_creator_balance < v_creator_amount then
      raise exception 'CREATOR_REVENUE_INCONSISTENT';
    end;
    update public.likes set active=false where post_id=p_post and user_id=v_user;
    update public.wallets
      set balance=balance+v_amount, available_balance=available_balance+v_amount, updated_at=now()
      where user_id=v_user;
    insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
      values(v_user,'credit',v_amount,'like_refund','post',p_post,v_action,(select available_balance from public.wallets where user_id=v_user));
    update public.wallets
      set creator_available_millieme=creator_available_millieme-v_creator_amount,
          balance=greatest(balance-v_creator_amount,0),
          updated_at=now()
      where user_id=v_creator;
    insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
      values(v_creator,'debit',v_creator_amount,'creator_like_refund','post',p_post,'refund-creator:'||v_action,(select creator_available_millieme from public.wallets where user_id=v_creator));
    insert into public.platform_accounting_entries(entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata)
      values('creator_like_refund',v_creator_amount,v_creator,v_user,'post',p_post::text,'commission-reversal:'||v_action,jsonb_build_object('gross_refund',v_amount));
    return jsonb_build_object('liked',false,'refunded',v_amount);
  end;

  select available_balance into v_balance from public.wallets where user_id=v_user for update;
  if v_balance is null then raise exception 'Wallet not found'; end;
  if v_balance < v_amount then raise exception 'INSUFFICIENT_BALANCE'; end;
  v_creator_amount := (v_amount * public.setting_int('creator_share_bps') / 10000);

  update public.wallets
    set balance=balance-v_amount, available_balance=available_balance-v_amount, updated_at=now()
    where user_id=v_user;
  insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
    values(v_user,'debit',v_amount,'like_purchase','post',p_post,'like:'||p_request||':'||v_user||':'||p_post,(select available_balance from public.wallets where user_id=v_user));

  update public.wallets
    set creator_available_millieme=creator_available_millieme+v_creator_amount,
        balance=balance+v_creator_amount,
        updated_at=now()
    where user_id=v_creator;
  insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
    values(v_creator,'credit',v_creator_amount,'creator_like_revenue','post',p_post,'creator:like:'||p_request||':'||v_user||':'||p_post,(select creator_available_millieme from public.wallets where user_id=v_creator));
  insert into public.platform_accounting_entries(entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata)
    values('creator_like_revenue',v_creator_amount,v_creator,v_user,'post',p_post::text,'creator-revenue:like:'||p_request||':'||v_user||':'||p_post,jsonb_build_object('gross',v_amount,'creator_share',v_creator_amount));
  insert into public.platform_accounting_entries(entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata)
    values('likora_like_commission',v_amount-v_creator_amount,v_creator,v_user,'post',p_post::text,'commission:like:'||p_request||':'||v_user||':'||p_post,jsonb_build_object('gross',v_amount));

  insert into public.likes(post_id,user_id,active)
    values(p_post,v_user,true)
    on conflict(post_id,user_id) do update set active=true,created_at=now();
  return jsonb_build_object('liked',true,'charged',v_amount);
end; $$;

create or replace function public.add_paid_comment(p_post uuid,p_request uuid,p_body text)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_user uuid := auth.uid();
  v_creator uuid;
  v_amount bigint := public.setting_int('comment_price');
  v_creator_amount bigint;
  v_balance bigint;
  v_key text := 'comment:'||p_request||':'||v_user||':'||p_post;
begin
  if v_user is null then raise exception 'Authentication required'; end;
  if length(trim(p_body))=0 then raise exception 'Comment cannot be empty'; end;
  if exists(select 1 from public.wallet_transactions where idempotency_key=v_key) then
    return jsonb_build_object('already_processed',true);
  end;
  select creator_id into v_creator from public.posts where id=p_post;
  if v_creator is null then raise exception 'Post not found'; end;
  select available_balance into v_balance from public.wallets where user_id=v_user for update;
  if v_balance is null then raise exception 'Wallet not found'; end;
  if v_balance < v_amount then raise exception 'INSUFFICIENT_BALANCE'; end;
  v_creator_amount := (v_amount * public.setting_int('creator_share_bps') / 10000);

  update public.wallets
    set balance=balance-v_amount, available_balance=available_balance-v_amount, updated_at=now()
    where user_id=v_user;
  insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
    values(v_user,'debit',v_amount,'comment_purchase','post',p_post,v_key,(select available_balance from public.wallets where user_id=v_user));
  insert into public.comments(post_id,user_id,body) values(p_post,v_user,btrim(p_body));

  update public.wallets
    set creator_available_millieme=creator_available_millieme+v_creator_amount,
        balance=balance+v_creator_amount,
        updated_at=now()
    where user_id=v_creator;
  insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
    values(v_creator,'credit',v_creator_amount,'creator_comment_revenue','post',p_post,'creator:'||v_key,(select creator_available_millieme from public.wallets where user_id=v_creator));
  insert into public.platform_accounting_entries(entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata)
    values('creator_comment_revenue',v_creator_amount,v_creator,v_user,'post',p_post::text,'creator-revenue:'||v_key,jsonb_build_object('gross',v_amount));
  insert into public.platform_accounting_entries(entry_type,amount_millieme,creator_id,user_id,reference_type,reference_id,idempotency_key,metadata)
    values('likora_comment_commission',v_amount-v_creator_amount,v_creator,v_user,'post',p_post::text,'commission:'||v_key,jsonb_build_object('gross',v_amount));
  return jsonb_build_object('charged',v_amount);
end; $$;

create or replace function public.validate_payment(p_payment uuid,p_decision text,p_reason text default null)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_payment public.payment_requests%rowtype;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end;
  select * into v_payment from public.payment_requests where id=p_payment for update;
  if v_payment.status<>'pending' then raise exception 'Payment already decided'; end;
  if p_decision='validated' then
    update public.payment_requests set status='validated',decided_by=auth.uid(),decided_at=now() where id=p_payment;
    if v_payment.kind='account_activation' then
      update public.profiles set status='active',updated_at=now() where id=v_payment.user_id;
      insert into public.notifications(user_id,type,title,message)
        values(v_payment.user_id,'account_activated','Compte activé','Votre compte LIKORA est maintenant actif.');
    elsif v_payment.kind='wallet_recharge' then
      update public.wallets
        set balance=balance+v_payment.amount,
            available_balance=available_balance+v_payment.amount,
            updated_at=now()
        where user_id=v_payment.user_id;
      insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
        values(v_payment.user_id,'credit',v_payment.amount,'wallet_recharge','payment_request',p_payment,'payment:'||p_payment,(select available_balance from public.wallets where user_id=v_payment.user_id));
      insert into public.platform_accounting_entries(entry_type,amount_millieme,user_id,reference_type,reference_id,idempotency_key,metadata)
        values('real_cash_recharge',v_payment.amount,v_payment.user_id,'payment_request',p_payment::text,'cash-recharge:'||p_payment,jsonb_build_object('provider',v_payment.provider));
      insert into public.notifications(user_id,type,title,message)
        values(v_payment.user_id,'wallet_recharged','Recharge validée','Votre recharge de '||(v_payment.amount/1000)::text||' FCFA a été validée et ajoutée à votre portefeuille.');
    end;
  elsif p_decision='rejected' then
    update public.payment_requests set status='rejected',rejection_reason=p_reason,decided_by=auth.uid(),decided_at=now() where id=p_payment;
    insert into public.notifications(user_id,type,title,message)
      values(v_payment.user_id,'payment_rejected','Paiement refusé',coalesce(p_reason,'Votre paiement a été refusé après vérification.'));
  else
    raise exception 'Invalid payment decision';
  end;
  insert into public.audit_logs(actor_id,action,target_type,target_id,metadata)
    values(auth.uid(),'payment_'||p_decision,'payment_request',p_payment::text,jsonb_build_object('reason',p_reason));
end; $$;
