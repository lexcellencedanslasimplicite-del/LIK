create or replace function public.get_platform_revenue_summary()
returns table(
  account_activation_revenue bigint,
  creator_subscription_revenue bigint,
  creator_plus_subscription_revenue bigint,
  like_commission_revenue bigint,
  comment_commission_revenue bigint,
  total_commission_revenue bigint,
  total_platform_revenue bigint
)
language plpgsql
stable
security definer
set search_path=public
as $$
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;

  return query
  with validated_payments as (
    select
      coalesce(sum(amount) filter(where kind='account_activation'),0)::bigint as account_activation_revenue,
      coalesce(sum(amount) filter(where kind='creator_subscription'),0)::bigint as creator_subscription_revenue,
      coalesce(sum(amount) filter(where kind='creator_plus_subscription'),0)::bigint as creator_plus_subscription_revenue
    from public.payment_requests
    where status='validated'
      and kind in ('account_activation','creator_subscription','creator_plus_subscription')
  ),
  commissions as (
    select
      coalesce(sum(amount_millieme) filter(where entry_type='likora_like_commission'),0)::bigint as like_commission_revenue,
      coalesce(sum(amount_millieme) filter(where entry_type='likora_comment_commission'),0)::bigint as comment_commission_revenue
    from public.platform_accounting_entries commission
    where entry_type in ('likora_like_commission','likora_comment_commission')
      and (
        entry_type<>'likora_like_commission'
        or not exists(
          select 1
          from public.platform_accounting_entries refund
          where refund.entry_type='creator_like_refund'
            and refund.idempotency_key=replace(
              commission.idempotency_key,
              'commission:like:',
              'commission-reversal:refund-user:like:'
            )
        )
      )
  )
  select
    validated_payments.account_activation_revenue,
    validated_payments.creator_subscription_revenue,
    validated_payments.creator_plus_subscription_revenue,
    commissions.like_commission_revenue,
    commissions.comment_commission_revenue,
    commissions.like_commission_revenue+commissions.comment_commission_revenue,
    validated_payments.account_activation_revenue+
      validated_payments.creator_subscription_revenue+
      validated_payments.creator_plus_subscription_revenue+
      commissions.like_commission_revenue+
      commissions.comment_commission_revenue
  from validated_payments cross join commissions;
end;
$$;

revoke all on function public.get_platform_revenue_summary() from public, anon;
grant execute on function public.get_platform_revenue_summary() to authenticated;
