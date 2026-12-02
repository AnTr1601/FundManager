-- ============================================================
--  RLS — chỉ chủ quỹ thao tác quỹ của mình (FR-02).
--  KHÔNG có policy DELETE cho transactions/audit_logs (AT-19);
--  audit_logs không có INSERT/UPDATE cho user (append-only, AT-20) —
--  chỉ trigger (SECURITY DEFINER) ghi.
--  Đọc theo token (thành viên/công khai) dùng service_role ở lớp server
--  (bỏ qua RLS), nên không cần policy anon ở đây.
-- ============================================================

create or replace function public.is_fund_owner(f uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.funds where id = f and owner_id = auth.uid()
  );
$$;

alter table public.funds                   enable row level security;
alter table public.members                 enable row level security;
alter table public.transactions            enable row level security;
alter table public.attachments             enable row level security;
alter table public.audit_logs              enable row level security;
alter table public.pending_reconciliations enable row level security;
alter table public.processed_bank_refs     enable row level security;

-- ---- funds: chủ sở hữu toàn quyền trừ xóa ----
create policy funds_select on public.funds for select using (owner_id = auth.uid());
create policy funds_insert on public.funds for insert with check (owner_id = auth.uid());
create policy funds_update on public.funds for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
-- (không có funds_delete)

-- ---- members ----
create policy members_select on public.members for select using (public.is_fund_owner(fund_id));
create policy members_insert on public.members for insert with check (public.is_fund_owner(fund_id));
create policy members_update on public.members for update using (public.is_fund_owner(fund_id)) with check (public.is_fund_owner(fund_id));
create policy members_delete on public.members for delete using (public.is_fund_owner(fund_id));

-- ---- transactions: KHÔNG có DELETE (BR-03/AT-19) ----
create policy txn_select on public.transactions for select using (public.is_fund_owner(fund_id));
create policy txn_insert on public.transactions for insert with check (public.is_fund_owner(fund_id));
create policy txn_update on public.transactions for update using (public.is_fund_owner(fund_id)) with check (public.is_fund_owner(fund_id));

-- ---- attachments (theo quỹ của giao dịch) ----
create policy att_select on public.attachments for select using (
  exists (select 1 from public.transactions t
          where t.id = attachments.transaction_id and public.is_fund_owner(t.fund_id)));
create policy att_insert on public.attachments for insert with check (
  exists (select 1 from public.transactions t
          where t.id = attachments.transaction_id and public.is_fund_owner(t.fund_id)));

-- ---- audit_logs: CHỈ ĐỌC (append-only, AT-20) ----
create policy audit_select on public.audit_logs for select using (public.is_fund_owner(fund_id));
-- (không có insert/update/delete cho user — trigger SECURITY DEFINER ghi)

-- ---- pending_reconciliations: chủ quỹ xem + xử lý; insert do webhook (service_role) ----
create policy pending_select on public.pending_reconciliations for select
  using (fund_id is null or public.is_fund_owner(fund_id));
create policy pending_delete on public.pending_reconciliations for delete
  using (fund_id is null or public.is_fund_owner(fund_id));
-- (không có insert cho user — webhook dùng service_role)

-- ---- processed_bank_refs: chỉ service_role (không policy ⇒ user bị chặn) ----
