-- Keep postnatal records on the patient for whom they were created.
create function private.guard_postnatal_patient_link() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.patient_id is distinct from old.patient_id or new.clinic_id is distinct from old.clinic_id then
    raise exception 'Postnatal patient link is immutable' using errcode = '23514';
  end if;
  if tg_table_name = 'newborn_vaccinations' then
    if new.newborn_id is distinct from old.newborn_id then
      raise exception 'Vaccination newborn link is immutable' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

create trigger guard_postnatal_patient_link before update on public.newborns
  for each row execute function private.guard_postnatal_patient_link();
create trigger guard_postnatal_patient_link before update on public.postnatal_visits
  for each row execute function private.guard_postnatal_patient_link();
create trigger guard_postnatal_patient_link before update on public.newborn_vaccinations
  for each row execute function private.guard_postnatal_patient_link();

-- Replace the original relationship under the same name so PostgREST still
-- has a single relationship for the newborn's vaccination list.
alter table public.newborns
  add constraint newborn_patient_clinic_key unique (id, patient_id, clinic_id);
alter table public.newborn_vaccinations
  drop constraint newborn_vaccinations_newborn_id_fkey,
  add constraint newborn_vaccinations_newborn_id_fkey
    foreign key (newborn_id, patient_id, clinic_id)
    references public.newborns (id, patient_id, clinic_id) on delete cascade;
