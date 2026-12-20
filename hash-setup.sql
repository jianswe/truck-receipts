-- Exact-photo duplicate check
alter table receipts add column if not exists photo_hash text;
create index if not exists receipts_user_hash on receipts(user_id, photo_hash);
