create or replace function public.validate_payment(p_payment uuid,p_decision text,p_reason text default null)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_payment public.payment_requests%rowtype;
  v_plan text;
  v_quota integer;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end;

  select * into v_payment
  from public.payment_requests
  where id=p_payment
  for update;

  if v_payment.status<>'pending' then
    raise exception 'Payment already decided';
  end;

  if p_decision='validated' then
    update public.payment_requests
      set status='validated',decided_by=auth.uid(),decided_at=now()
      where id=p_payment;

    if v_payment.kind='account_activation' then
      update public.profiles set status='active',updated_at=now()
      where id=v_payment.user_id;
      insert into public.notifications(user_id,type,title,message)
      values(v_payment.user_id,'account_activated','Compte activé','Votre compte LIKORA est maintenant actif.');

    elsif v_payment.kind='wallet_recharge' then
      update public.wallets
        set balance=balance+v_payment.amount,
            available_balance=available_balance+v_payment.amount,
            updated_at=now()
        where user_id=v_payment.user_id;
      insert into public.wallet_transactions(
        wallet_owner,direction,amount,category,reference_type,reference_id,idempotency_key,balance_after
      ) values(
        v_payment.user_id,'credit',v_payment.amount,'wallet_recharge','payment_request',p_payment,
        'payment:'||p_payment,(select available_balance from public.wallets where user_id=v_payment.user_id)
      );

    elsif v_payment.kind='creator_subscription' or v_payment.kind='creator_plus_subscription' then
      v_plan:=case when v_payment.kind='creator_plus_subscription' then 'creator_plus' else 'creator' end;
      v_quota:=case when v_plan='creator_plus' then 30 else 15 end;

      update public.profiles set status='active',updated_at=now()
      where id=v_payment.user_id;

      insert into public.user_roles(user_id,role)
      values(v_payment.user_id,'creator')
      on conflict(user_id) do update set role='creator',granted_at=now();

      insert into public.creator_subscriptions(
        user_id,plan_id,starts_at,ends_at,status
      ) values(
        v_payment.user_id,v_plan,now(),now()+interval '1 month','active'
      );

      insert into public.notifications(user_id,type,title,message)
      values(
        v_payment.user_id,
        'creator_subscription_activated',
        'Abonnement créateur activé',
        'Votre abonnement '||(case when v_plan='creator_plus' then 'Créateur Plus' else 'Créateur' end)||
        ' est actif. Vous pouvez publier jusqu’à '||v_quota::text||' créations par mois.'
      );
    end;

  elsif p_decision='rejected' then
    update public.payment_requests
      set status='rejected',rejection_reason=p_reason,
          decided_by=auth.uid(),decided_at=now()
      where id=p_payment;
    insert into public.notifications(user_id,type,title,message)
    values(
      v_payment.user_id,'payment_rejected','Paiement refusé',
      coalesce(p_reason,'Votre paiement a été refusé après vérification.')
    );
  else
    raise exception 'Invalid payment decision';
  end;

  insert into public.audit_logs(actor_id,action,target_type,target_id,metadata)
  values(auth.uid(),'payment_'||p_decision,'payment_request',p_payment::text,jsonb_build_object('reason',p_reason));
end; $$;
