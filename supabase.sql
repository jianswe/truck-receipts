-- Run this once in Supabase: SQL Editor > New query > paste > Run

create table if not exists receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  receipt_date date,
  merchant text,
  category text,
  gallons numeric,
  tax numeric,
  total numeric,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table receipts enable row level security;
alter table scans enable row level security;

-- Each person can only see and change their own rows
create policy "own receipts select" on receipts for select using (auth.uid() = user_id);
create policy "own receipts insert" on receipts for insert with check (auth.uid() = user_id);
create policy "own receipts update" on receipts for update using (auth.uid() = user_id);
create policy "own receipts delete" on receipts for delete using (auth.uid() = user_id);
create policy "own scans select" on scans for select using (auth.uid() = user_id);
create policy "own scans insert" on scans for insert with check (auth.uid() = user_id);

create index if not exists receipts_user_date on receipts(user_id, receipt_date);
create index if not exists scans_user_created on scans(user_id, created_at);
