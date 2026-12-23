alter table public.subscription_plans enable row level security;
alter table public.creator_subscriptions enable row level security;

drop policy if exists subscription_plans_public_select on public.subscription_plans;
create policy subscription_plans_public_select
  on public.subscription_plans for select
  using(active or public.is_admin());

drop policy if exists creator_subscriptions_owner_select on public.creator_subscriptions;
create policy creator_subscriptions_owner_select
  on public.creator_subscriptions for select
  using(user_id=auth.uid() or public.is_admin());

drop policy if exists creator_subscriptions_admin_update on public.creator_subscriptions;
create policy creator_subscriptions_admin_update
  on public.creator_subscriptions for update
  using(public.is_admin())
  with check(public.is_admin());

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
