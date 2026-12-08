-- Digits-only last-10 form of patients.phone, same normalisation as the person_id backfill
-- (20261126000000). Lets the WhatsApp bot match "98765 43210" / "+91-98765-43210" exactly.
alter table public.patients
  add column if not exists phone_digits text
  generated always as (right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10)) stored;

create index if not exists patients_phone_digits_idx on public.patients (phone_digits);
