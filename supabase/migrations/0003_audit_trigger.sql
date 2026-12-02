-- ============================================================
--  Trigger ghi audit_logs tự động khi INSERT/UPDATE transactions
--  (FR-10.3, NFR-I3). Nguyên tử cùng thao tác ghi giao dịch.
--  SECURITY DEFINER để vượt RLS (audit_logs không có policy INSERT).
-- ============================================================

create or replace function public.write_txn_audit()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  act      text;
  old_json jsonb;
  actor    uuid;
begin
  if tg_op = 'INSERT' then
    act := 'create';
    old_json := null;
    actor := new.created_by;
  else -- UPDATE
    old_json := to_jsonb(old);
    if old.status = 'active' and new.status = 'voided' then
      act := 'void';
      actor := coalesce(new.voided_by, new.created_by);
    else
      act := 'update';
      actor := coalesce(new.updated_by, new.created_by);
    end if;
  end if;

  insert into public.audit_logs (
    fund_id, transaction_id, action, old_data, new_data, actor_id, created_at
  ) values (
    new.fund_id, new.id, act, old_json, to_jsonb(new), actor, now()
  );

  return new;
end;
$$;

create trigger trg_transactions_audit
  after insert or update on public.transactions
  for each row execute function public.write_txn_audit();
