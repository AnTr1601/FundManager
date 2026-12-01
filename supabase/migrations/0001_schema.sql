-- ============================================================
--  Quỹ Minh Bạch — Schema (Bước 3 §6). Postgres / Supabase.
--  Ràng buộc nghiệp vụ cứng ở DB; audit do trigger (0003) sinh.
-- ============================================================

create extension if not exists pgcrypto; -- gen_random_uuid()

-- ---- Quỹ ----
-- Ghi chú: owner_id/created_by/... là uuid của người dùng (khớp auth.uid() khi
-- đã bật Supabase Auth ở T28). KHÔNG ràng buộc FK tới auth.users để adapter +
-- contract test chạy được với uuid tùy ý qua service_role trước khi có OAuth.
create table public.funds (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null,
  name                text not null check (char_length(name) between 1 and 100),
  description         text check (description is null or char_length(description) <= 500),
  target_per_member   bigint not null default 0 check (target_per_member >= 0),
  bank_bin            text,
  bank_account_number text,
  bank_account_name   text,
  transfer_prefix     text check (transfer_prefix is null or char_length(transfer_prefix) <= 20),
  member_token        text not null unique,
  public_token        text not null unique,
  public_enabled      boolean not null default false,
  created_at          timestamptz not null default now()
);
create index funds_owner_idx on public.funds (owner_id);

-- ---- Thành viên ----
create table public.members (
  id         uuid primary key default gen_random_uuid(),
  fund_id    uuid not null references public.funds (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 100),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create index members_fund_idx on public.members (fund_id);

-- ---- Giao dịch ----
create table public.transactions (
  id                uuid primary key default gen_random_uuid(),
  fund_id           uuid not null references public.funds (id) on delete cascade,
  type              text not null check (type in ('income', 'expense')),
  amount            bigint not null check (amount > 0 and amount <= 1000000000),
  member_id         uuid references public.members (id),
  purpose           text check (purpose is null or char_length(purpose) <= 200),
  category          text check (category is null or category in
                      ('food','printing','gift','transport','charity','other')),
  payment_method    text check (payment_method is null or payment_method in ('transfer','cash')),
  note              text check (note is null or char_length(note) <= 500),
  no_receipt        boolean not null default false,
  no_receipt_reason text,
  txn_date          date not null,
  status            text not null default 'active' check (status in ('active','voided')),
  void_reason       text,
  voided_by         uuid,
  voided_at         timestamptz,
  created_by        uuid not null,
  updated_by        uuid, -- người sửa gần nhất (cho audit)
  created_at        timestamptz not null default now(),
  updated_at        timestamptz,
  source            text not null default 'manual' check (source in ('manual','bank')),
  external_ref      text, -- mã giao dịch ngân hàng (đối soát tự động)
  -- Quy tắc nghiệp vụ: income cần thành viên + hình thức; expense cần mục đích + danh mục.
  constraint income_needs_member check (type <> 'income' or member_id is not null),
  constraint income_needs_method check (type <> 'income' or payment_method is not null),
  constraint expense_needs_purpose check (type <> 'expense' or purpose is not null),
  constraint expense_needs_category check (type <> 'expense' or category is not null)
);
create index transactions_fund_idx on public.transactions (fund_id, txn_date desc, created_at desc);
create index transactions_member_idx on public.transactions (member_id);
-- Chống trùng khi đối soát tự động (mỗi giao dịch ngân hàng ghi tối đa 1 lần).
create unique index transactions_external_ref_uidx
  on public.transactions (external_ref) where external_ref is not null;

-- ---- Ảnh chứng từ ----
create table public.attachments (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  storage_path   text not null,
  size_bytes     bigint not null check (size_bytes >= 0 and size_bytes <= 512000),
  created_at     timestamptz not null default now()
);
create index attachments_txn_idx on public.attachments (transaction_id);

-- ---- Nhật ký (chỉ-thêm; do trigger ghi — xem 0003) ----
create table public.audit_logs (
  id             bigint generated always as identity primary key,
  fund_id        uuid not null references public.funds (id) on delete cascade,
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  action         text not null check (action in ('create','update','void')),
  old_data       jsonb,
  new_data       jsonb not null,
  actor_id       uuid not null,
  created_at     timestamptz not null default now()
);
create index audit_logs_fund_idx on public.audit_logs (fund_id, id desc);

-- ---- Đối soát: hàng chờ + dedup ----
create table public.pending_reconciliations (
  id           uuid primary key default gen_random_uuid(),
  external_ref text not null unique,
  amount       bigint not null check (amount > 0),
  content      text not null,
  fund_id      uuid references public.funds (id) on delete cascade,
  reason       text not null,
  received_at  timestamptz not null,
  created_at   timestamptz not null default now()
);

create table public.processed_bank_refs (
  external_ref text primary key,
  processed_at timestamptz not null default now()
);
