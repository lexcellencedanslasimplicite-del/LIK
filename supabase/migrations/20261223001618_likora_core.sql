create extension if not exists pgcrypto;

create type account_status as enum ('pending','active','suspended');
create type payment_status as enum ('pending','validated','refunded','rejected');
create type withdrawal_status as enum ('pending','processing','validated','rejected');
create type app_role as enum ('user','creator','admin');

create table public.platform_settings (
  key text primary key,
  value_json jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings(key,value_json) values
('mtn_number','{"value":"06 587 80 29"}'),
('airtel_number','{"value":"05 325 93 84"}'),
('whatsapp_number','{"value":"05 325 93 84"}'),
('mtn_transaction_number','{"value":""}'),
('airtel_transaction_number','{"value":""}'),
('hero_image','{"value":"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1400&q=90"}'),
('auth_image','{"value":"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1000&q=90"}'),
('creator_image_1','{"value":"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=90"}'),
('creator_image_2','{"value":"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=90"}'),
('creator_image_3','{"value":"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=90"}'),
('account_activation_fee','{"value":50000}'),
('like_price','{"value":2500}'),
('comment_price','{"value":1000}'),
('creator_share_bps','{"value":9000}'),
('creator_monthly_price','{"value":250000}'),
('creator_plus_monthly_price','{"value":500000}'),
('minimum_recharge','{"value":50000}'),
('minimum_withdrawal','{"value":1000000}'),
('proof_max_bytes','{"value":5242880}');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  avatar_url text,
  bio text,
  locale text not null default 'fr',
  status account_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role app_role not null default 'user',
  granted_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin')
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name,username,status)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name','Membre LIKORA'),
         nullif(regexp_replace(lower(coalesce(new.raw_user_meta_data->>'full_name','membre')),'[^a-z0-9]+','-','g'),'' ) || '-' || substr(new.id::text,1,6),'pending');
  insert into public.user_roles(user_id,role) values(new.id,'user');
  insert into public.wallets(user_id,balance,available_balance,blocked_balance) values(new.id,0,0,0);
  insert into public.notifications(user_id,type,title,message)
  values(new.id,'payment_required','Activez votre compte LIKORA','Effectuez le paiement unique de 500 FCFA et soumettez votre reçu.');
  return new;
end; $$;

create table public.subscription_plans (
  id text primary key,
  name text not null,
  monthly_price integer not null,
  quota_publications integer,
  active boolean not null default true
);
insert into public.subscription_plans(id,name,monthly_price,quota_publications) values
('creator','Créateur',2500,null),('creator_plus','Créateur Plus',5000,null);

create table public.creator_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  content_type text not null check(content_type in ('text','photo','video','music')),
  title text,
  body text,
  category text,
  status text not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  kind text not null,
  storage_path text not null,
  mime_type text,
  size_bytes integer,
  thumbnail boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(post_id,user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower_id,creator_id)
);

create table public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check(balance>=0),
  available_balance bigint not null default 0 check(available_balance>=0),
  blocked_balance bigint not null default 0 check(blocked_balance>=0),
  updated_at timestamptz not null default now()
);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_owner uuid not null references public.profiles(id),
  direction text not null check(direction in ('credit','debit','block','unblock')),
  amount bigint not null check(amount>=0),
  category text not null,
  reference_type text,
  reference_id uuid,
  idempotency_key text unique not null,
  balance_after bigint,
  metadata jsonb not null default '{}'::jsonb,
  immutable boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  amount bigint not null check(amount>=0),
  provider text not null,
  transaction_number text,
  proof_path text,
  status payment_status not null default 'pending',
  rejection_reason text,
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null,
  status withdrawal_status not null default 'pending',
  payment_reference text,
  proof_path text,
  rejection_reason text,
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  post_id uuid references public.posts(id),
  comment_id uuid references public.comments(id),
  reason text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'unread',
  created_at timestamptz not null default now()
);

create table public.contact_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages(id) on delete cascade,
  recipient_email text not null,
  body text not null,
  status text not null default 'draft',
  replied_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index posts_creator_created_idx on public.posts(creator_id,created_at desc);
create index likes_post_idx on public.likes(post_id) where active;
create index comments_post_idx on public.comments(post_id,created_at desc);
create index wallet_owner_created_idx on public.wallet_transactions(wallet_owner,created_at desc);
create index payment_status_created_idx on public.payment_requests(status,created_at desc);

create or replace function public.setting_int(p_key text)
returns bigint language sql stable as $$ select coalesce((value_json->>'value')::bigint,0) from public.platform_settings where key=p_key $$;

create or replace function public.toggle_like(p_post uuid,p_request uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_creator uuid; v_key text:= 'like:'||p_request||':'||v_user||':'||p_post;
 v_existing boolean; v_balance bigint; v_amount bigint:=public.setting_int('like_price');
begin
 if v_user is null then raise exception 'Authentication required'; end;
 select creator_id into v_creator from public.posts where id=p_post;
 if v_creator is null then raise exception 'Post not found'; end;
 select available_balance into v_balance from public.wallets where user_id=v_user for update;
 if v_balance is null then raise exception 'Wallet not found'; end;
 if exists(select 1 from public.wallet_transactions where idempotency_key=v_key) then return jsonb_build_object('already_processed',true); end;
 select active into v_existing from public.likes where post_id=p_post and user_id=v_user;
 if v_existing is true then
   update public.likes set active=false where post_id=p_post and user_id=v_user;
   return jsonb_build_object('liked',false);
 end;
 if v_balance<v_amount then raise exception 'INSUFFICIENT_BALANCE'; end;
 update public.wallets set available_balance=available_balance-v_amount,balance=balance-v_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
 values(v_user,'debit',v_amount,'like_purchase','post',p_post,v_key,v_balance-v_amount);
 insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
 values(v_creator,'credit',(v_amount*public.setting_int('creator_share_bps')/10000),'creator_like_revenue','post',p_post,'creator:'||v_key,(select available_balance from public.wallets where user_id=v_creator));
 update public.wallets set available_balance=available_balance+(v_amount*public.setting_int('creator_share_bps')/10000),balance=balance+(v_amount*public.setting_int('creator_share_bps')/10000),updated_at=now() where user_id=v_creator;
 insert into public.likes(post_id,user_id,active) values(p_post,v_user,true)
 on conflict(post_id,user_id) do update set active=true,created_at=now();
 return jsonb_build_object('liked',true,'charged',v_amount);
end; $$;

create or replace function public.add_paid_comment(p_post uuid,p_request uuid,p_body text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid();v_creator uuid;v_key text:='comment:'||p_request||':'||v_user||':'||p_post;v_amount bigint:=public.setting_int('comment_price');v_balance bigint;
begin
 if v_user is null then raise exception 'Authentication required'; end;
 if length(trim(p_body))=0 then raise exception 'Comment cannot be empty'; end;
 if exists(select 1 from public.wallet_transactions where idempotency_key=v_key) then return jsonb_build_object('already_processed',true); end;
 select creator_id into v_creator from public.posts where id=p_post;
 select available_balance into v_balance from public.wallets where user_id=v_user for update;
 if v_balance<v_amount then raise exception 'INSUFFICIENT_BALANCE'; end;
 update public.wallets set available_balance=available_balance-v_amount,balance=balance-v_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
 values(v_user,'debit',v_amount,'comment_purchase','post',p_post,v_key,v_balance-v_amount);
 insert into public.comments(post_id,user_id,body) values(p_post,v_user,trim(p_body));
 update public.wallets set available_balance=available_balance+(v_amount*9000/10000),balance=balance+(v_amount*9000/10000),updated_at=now() where user_id=v_creator;
 insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
 values(v_creator,'credit',(v_amount*9000/10000),'creator_comment_revenue','post',p_post,'creator:'||v_key,(select available_balance from public.wallets where user_id=v_creator));
 return jsonb_build_object('charged',v_amount);
end; $$;

create or replace function public.request_withdrawal(p_request uuid,p_amount bigint)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid();v_available bigint;v_min bigint:=public.setting_int('minimum_withdrawal');v_id uuid;
begin
 select available_balance into v_available from public.wallets where user_id=v_user for update;
 if p_amount<v_min then raise exception 'WITHDRAWAL_BELOW_MINIMUM'; end;
 if v_available<p_amount then raise exception 'INSUFFICIENT_BALANCE'; end;
 insert into public.withdrawal_requests(id,creator_id,amount,status) values(p_request,v_user,p_amount,'pending') returning id into v_id;
 update public.wallets set available_balance=available_balance-p_amount,blocked_balance=blocked_balance+p_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
 values(v_user,'block',p_amount,'withdrawal_block','withdrawal',v_id,'withdraw-block:'||v_id,v_available-p_amount);
 return v_id;
end; $$;

create or replace function public.validate_payment(p_payment uuid,p_decision text,p_reason text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_payment public.payment_requests%rowtype;
begin
 if not public.is_admin() then raise exception 'Forbidden'; end;
 select * into v_payment from public.payment_requests where id=p_payment for update;
 if v_payment.status<>'pending' then raise exception 'Payment already decided'; end;
 if p_decision='validated' then
   update public.payment_requests set status='validated',decided_by=auth.uid(),decided_at=now() where id=p_payment;
   if v_payment.kind='account_activation' then update public.profiles set status='active',updated_at=now() where id=v_payment.user_id;
   else
     update public.wallets set balance=balance+v_payment.amount,available_balance=available_balance+v_payment.amount,updated_at=now() where user_id=v_payment.user_id;
     insert into public.wallet_transactions(wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after)
     values(v_payment.user_id,'credit',v_payment.amount,'wallet_recharge','payment_request',p_payment,'payment:'||p_payment,(select available_balance from public.wallets where user_id=v_payment.user_id));
   end;
 else
   update public.payment_requests set status='rejected',rejection_reason=p_reason,decided_by=auth.uid(),decided_at=now() where id=p_payment;
 end;
 insert into public.audit_logs(actor_id,action,target_type,target_id,metadata) values(auth.uid(),'payment_'||p_decision,'payment_request',p_payment::text,jsonb_build_object('reason',p_reason));
end; $$;

create or replace function public.prevent_wallet_mutation()
returns trigger language plpgsql as $$ begin raise exception 'Direct wallet mutations are forbidden'; end; $$;
create trigger wallets_no_direct_update before update or delete on public.wallets for each row execute function public.prevent_wallet_mutation();
create trigger wallet_transactions_immutable before update or delete on public.wallet_transactions for each row execute function public.prevent_wallet_mutation();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.payment_requests enable row level security;
alter table public.withdrawal_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.contact_messages enable row level security;
alter table public.contact_replies enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select on public.profiles for select using(true);
create policy profiles_update on public.profiles for update using(id=auth.uid());
create policy profiles_admin_update on public.profiles for update using(public.is_admin()) with check(public.is_admin());
create policy profiles_admin_delete on public.profiles for delete using(public.is_admin());
create policy roles_no_browser on public.user_roles for select using(user_id=auth.uid() or public.is_admin());
create policy posts_public on public.posts for select using(status='published');
create policy posts_creator on public.posts for all using(creator_id=auth.uid()) with check(creator_id=auth.uid());
create policy posts_admin on public.posts for all using(public.is_admin()) with check(public.is_admin());
create policy media_public on public.post_media for select using(exists(select 1 from public.posts p where p.id=post_id and p.status='published'));
create policy media_creator on public.post_media for all using(exists(select 1 from public.posts p where p.id=post_id and p.creator_id=auth.uid())) with check(exists(select 1 from public.posts p where p.id=post_id and p.creator_id=auth.uid()));
create policy likes_user on public.likes for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy comments_user on public.comments for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy follows_user on public.follows for all using(follower_id=auth.uid()) with check(follower_id=auth.uid());
create policy wallet_owner on public.wallets for select using(user_id=auth.uid() or public.is_admin());
create policy ledger_owner on public.wallet_transactions for select using(wallet_owner=auth.uid() or public.is_admin());
create policy payments_owner on public.payment_requests for select using(user_id=auth.uid() or public.is_admin());
create policy payments_insert on public.payment_requests for insert with check(user_id=auth.uid());
create policy withdrawals_owner on public.withdrawal_requests for select using(creator_id=auth.uid() or public.is_admin());
create policy withdrawals_insert on public.withdrawal_requests for insert with check(creator_id=auth.uid());
create policy withdrawals_admin_update on public.withdrawal_requests for update using(public.is_admin()) with check(public.is_admin());
create policy notifications_owner on public.notifications for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy reports_owner on public.reports for insert with check(reporter_id=auth.uid());
create policy reports_admin on public.reports for all using(public.is_admin()) with check(public.is_admin());
create policy contact_public_insert on public.contact_messages for insert with check(true);
create policy contact_admin on public.contact_messages for select using(public.is_admin());
create policy contact_admin_update on public.contact_messages for update using(public.is_admin()) with check(public.is_admin());
create policy contact_replies_admin on public.contact_replies for all using(public.is_admin()) with check(public.is_admin());
create policy settings_public on public.platform_settings for select using(true);
create policy settings_admin_update on public.platform_settings for update using(public.is_admin()) with check(public.is_admin());
create policy audit_admin on public.audit_logs for select using(public.is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('payment-proofs','payment-proofs',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
insert into storage.buckets(id,name,public,file_size_limit)
values('post-media','post-media',true,104857600) on conflict(id) do nothing;

create policy payment_proof_owner_upload on storage.objects for insert with check(bucket_id='payment-proofs' and auth.uid()::text=(storage.foldername(name))[2]);
create policy payment_proof_owner_read on storage.objects for select using(bucket_id='payment-proofs' and ((storage.foldername(name))[2]=auth.uid()::text or public.is_admin()));

create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
