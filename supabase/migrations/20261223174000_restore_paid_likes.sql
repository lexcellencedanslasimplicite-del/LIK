update public.likes liked
set active=true
where liked.active=false
  and exists (
    select 1
    from public.wallet_transactions debit
    where debit.wallet_owner=liked.user_id
      and debit.direction='debit'
      and debit.category='like_purchase'
      and debit.reference_type='post'
      and debit.reference_id=liked.post_id
  );
