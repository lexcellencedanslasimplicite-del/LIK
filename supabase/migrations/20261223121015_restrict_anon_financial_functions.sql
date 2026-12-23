-- Authenticated users retain these guarded RPCs; anonymous access is unnecessary.
revoke execute on function public.add_paid_comment(uuid,uuid,text) from public, anon;
grant execute on function public.add_paid_comment(uuid,uuid,text) to authenticated;

revoke execute on function public.request_withdrawal(uuid,bigint) from public, anon;
grant execute on function public.request_withdrawal(uuid,bigint) to authenticated;

revoke execute on function public.submit_wallet_recharge(uuid,bigint,text,text,text,text) from public, anon;
grant execute on function public.submit_wallet_recharge(uuid,bigint,text,text,text,text) to authenticated;

revoke execute on function public.toggle_like(uuid,uuid) from public, anon;
grant execute on function public.toggle_like(uuid,uuid) to authenticated;

revoke execute on function public.validate_payment(uuid,text,text) from public, anon;
grant execute on function public.validate_payment(uuid,text,text) to authenticated;
