-- Run on a disposable local Supabase database. All synthetic rows roll back.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email)
values ('c0000000-0000-4000-8000-000000000001', 'postnatal-regression@example.invalid');
insert into public.clinics (id, name)
values ('c0000000-0000-4000-8000-000000000010', 'Synthetic postnatal clinic'),
       ('c0000000-0000-4000-8000-000000000020', 'Synthetic neighbouring clinic');
insert into public.profiles (id, clinic_id, full_name, role)
values ('c0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000010', 'Synthetic doctor', 'doctor');
insert into public.patients (id, clinic_id, name) values
  ('c0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000010', 'First synthetic mother'),
  ('c0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000010', 'Second synthetic mother'),
  ('c0000000-0000-4000-8000-000000000021', 'c0000000-0000-4000-8000-000000000020', 'Other clinic synthetic mother');
insert into public.newborns (id, patient_id, birth_date, birth_weight_kg) values
  ('c0000000-0000-4000-8000-000000000013', 'c0000000-0000-4000-8000-000000000011', current_date, 3),
  ('c0000000-0000-4000-8000-000000000014', 'c0000000-0000-4000-8000-000000000012', current_date, 3),
  ('c0000000-0000-4000-8000-000000000022', 'c0000000-0000-4000-8000-000000000021', current_date, 3);
insert into public.postnatal_visits (patient_id, code, due_from, due_to)
values ('c0000000-0000-4000-8000-000000000011', 'PNC_D3', current_date, current_date);

select set_config('request.jwt.claim.sub','c0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare
  mother constant uuid := 'c0000000-0000-4000-8000-000000000011';
  different_mother constant uuid := 'c0000000-0000-4000-8000-000000000012';
  baby constant uuid := 'c0000000-0000-4000-8000-000000000013';
  foreign_baby uuid;
  failed_constraint text;
begin
  foreach foreign_baby in array array[
    'c0000000-0000-4000-8000-000000000014'::uuid,
    'c0000000-0000-4000-8000-000000000022'::uuid
  ] loop
    begin
      insert into public.newborn_vaccinations (patient_id, newborn_id, vaccine)
      values (mother, foreign_baby, 'BCG');
      raise exception 'Vaccination was attached to the wrong newborn';
    exception when foreign_key_violation then
      get stacked diagnostics failed_constraint = constraint_name;
      if failed_constraint <> 'newborn_vaccinations_newborn_id_fkey' then raise; end if;
    end;
  end loop;

  insert into public.newborn_vaccinations (patient_id, newborn_id, vaccine)
  values (mother, baby, 'BCG');
  update public.newborn_vaccinations set given_on = current_date where newborn_id = baby;
  if not found then raise exception 'Legitimate vaccination update failed'; end if;
  update public.postnatal_visits set notes = 'Synthetic follow-up' where patient_id = mother;
  if not found then raise exception 'Legitimate postnatal note update failed'; end if;

  begin
    update public.newborns set patient_id = different_mother where id = baby;
    raise exception 'Newborn was moved to another mother';
  exception when check_violation then
    if sqlerrm <> 'Postnatal patient link is immutable' then raise; end if;
  end;
  begin
    update public.postnatal_visits set patient_id = different_mother where patient_id = mother;
    raise exception 'Postnatal visit was moved to another mother';
  exception when check_violation then
    if sqlerrm <> 'Postnatal patient link is immutable' then raise; end if;
  end;
  begin
    update public.newborn_vaccinations
      set newborn_id = 'c0000000-0000-4000-8000-000000000014' where newborn_id = baby;
    raise exception 'Vaccination was moved to another newborn';
  exception when check_violation then
    if sqlerrm <> 'Vaccination newborn link is immutable' then raise; end if;
  end;
end $$;
reset role;
rollback;
