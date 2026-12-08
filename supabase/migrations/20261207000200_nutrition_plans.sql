create table public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null references public.patients(id),
  hb numeric check (hb > 0 and hb <= 25),
  trimester integer check (trimester between 1 and 3),
  plan text not null check (length(plan) between 1 and 12000),
  source text not null check (source in ('local_ai','general','manual')),
  reviewed_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.nutrition_plans enable row level security;
create policy nutrition_read on public.nutrition_plans for select to authenticated using (clinic_id = (select private.current_clinic_id()));
create policy nutrition_insert on public.nutrition_plans for insert to authenticated with check (
  clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()) and reviewed_by = auth.uid()
  and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
);
create index nutrition_patient_history on public.nutrition_plans(patient_id,created_at desc);
