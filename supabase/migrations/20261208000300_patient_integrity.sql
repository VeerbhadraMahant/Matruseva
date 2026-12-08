-- Patient integrity.
-- 1) update_patient_with_schedule: updates the patient and applies the rebuilt
--    care-event schedule in ONE transaction, so an LMP/Rh edit can no longer
--    leave the schedule half-updated.
-- 2) One clinic_patient_no (card number) per clinic, case-insensitive, so the
--    QR card lookup (resolvePatientCard) never sees two patients for one card.

-- SECURITY INVOKER: the caller's RLS applies to every statement.
-- p_date_updates: [{template_item_id, due_from, due_to, skipped_reason}] for open, non-staff-skipped events.
-- p_skip: template_item_ids the corrected schedule no longer includes.
-- p_inserts: [{clinic_id, template_item_id, name, kind, due_from, due_to, skipped_reason}].
create or replace function public.update_patient_with_schedule(
  p_patient_id uuid,
  p_patient jsonb,
  p_date_updates jsonb,
  p_skip uuid[],
  p_inserts jsonb
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.patients p
  set name = p_patient->>'name',
      clinic_patient_no = p_patient->>'clinic_patient_no',
      phone = p_patient->>'phone',
      alt_phone = p_patient->>'alt_phone',
      age = (p_patient->>'age')::int,
      address = p_patient->>'address',
      gravida = (p_patient->>'gravida')::int,
      para = (p_patient->>'para')::int,
      blood_group = p_patient->>'blood_group',
      rh_negative = coalesce((p_patient->>'rh_negative')::boolean, false),
      lmp = (p_patient->>'lmp')::date,
      edd = (p_patient->>'edd')::date,
      edd_source = coalesce(p_patient->>'edd_source', 'lmp'),
      -- Key absent = questionnaire untouched.
      obstetric_questionnaire = case
        when p_patient ? 'obstetric_questionnaire' then nullif(p_patient->'obstetric_questionnaire', 'null'::jsonb)
        else p.obstetric_questionnaire
      end,
      updated_at = now()
  where p.id = p_patient_id;

  if not found then
    raise exception 'patient not found';
  end if;

  update public.care_events ce
  set due_from = u.due_from, due_to = u.due_to, skipped_reason = u.skipped_reason
  from jsonb_to_recordset(coalesce(p_date_updates, '[]'::jsonb)) as u(
    template_item_id uuid, due_from date, due_to date, skipped_reason text
  )
  where ce.patient_id = p_patient_id
    and ce.template_item_id = u.template_item_id
    and ce.completed_at is null
    and (ce.skipped_reason is null or ce.skipped_reason in ('late_booking', 'no_longer_applicable'))
    and (ce.due_from, ce.due_to, ce.skipped_reason) is distinct from (u.due_from, u.due_to, u.skipped_reason);

  update public.care_events
  set skipped_reason = 'no_longer_applicable'
  where patient_id = p_patient_id
    and template_item_id = any(coalesce(p_skip, '{}'::uuid[]))
    and completed_at is null
    and skipped_reason is null;

  insert into public.care_events (
    clinic_id, patient_id, template_item_id, name, kind, due_from, due_to, skipped_reason
  )
  select e.clinic_id, p_patient_id, e.template_item_id, e.name, e.kind, e.due_from, e.due_to, e.skipped_reason
  from jsonb_to_recordset(coalesce(p_inserts, '[]'::jsonb)) as e(
    clinic_id uuid, template_item_id uuid, name text, kind text,
    due_from date, due_to date, skipped_reason text
  );
end;
$$;

revoke execute on function public.update_patient_with_schedule(uuid, jsonb, jsonb, uuid[], jsonb) from public, anon;
grant execute on function public.update_patient_with_schedule(uuid, jsonb, jsonb, uuid[], jsonb) to authenticated;

-- ASSUMPTION: no clinic has two patients with the same card number (ignoring case).
-- Existing duplicates are NOT changed. If any exist, this migration skips the
-- index and raises a warning listing them; fix those cards by hand, then run the
-- create unique index statement below manually.
do $$
declare
  v_dupes text;
begin
  select string_agg(format('clinic %s card %s (%s patients)', clinic_id, card, n), '; ')
  into v_dupes
  from (
    select clinic_id, lower(clinic_patient_no) as card, count(*) as n
    from public.patients
    where clinic_patient_no is not null
    group by clinic_id, lower(clinic_patient_no)
    having count(*) > 1
  ) d;

  if v_dupes is not null then
    raise warning 'patients_clinic_card_no_uniq NOT created, duplicate card numbers: %. Clean them up, then run: create unique index patients_clinic_card_no_uniq on public.patients (clinic_id, lower(clinic_patient_no)) where clinic_patient_no is not null;', v_dupes;
  else
    create unique index if not exists patients_clinic_card_no_uniq
      on public.patients (clinic_id, lower(clinic_patient_no))
      where clinic_patient_no is not null;
  end if;
end;
$$;
