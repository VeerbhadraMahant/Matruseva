-- Keep registration-time missed windows distinct from overdue care after redating.
create or replace function public.update_patient_and_schedule(p_patient_id uuid, p_expected_updated_at timestamptz, p_changes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare c uuid := private.current_clinic_id(); old_patient public.patients%rowtype; new_lmp date := (p_changes->>'lmp')::date; new_rh boolean := (p_changes->>'rh_negative')::boolean; template uuid; today_ist date := (now() at time zone 'Asia/Kolkata')::date; registered_ist date; item record; date_from date; date_to date;
begin
  if c is null or new_lmp is null or new_lmp > today_ist or new_rh is null or nullif(trim(p_changes->>'name'),'') is null then raise exception 'Valid patient data required'; end if;
  select * into old_patient from public.patients where id=p_patient_id and clinic_id=c for update;
  if not found then raise exception 'Patient unavailable'; end if;
  if old_patient.updated_at is distinct from p_expected_updated_at then raise exception 'Patient changed; reload and retry'; end if;
  registered_ist := (old_patient.created_at at time zone 'Asia/Kolkata')::date;
  update public.patients set
    name=p_changes->>'name', clinic_patient_no=p_changes->>'clinic_patient_no', phone=p_changes->>'phone', alt_phone=p_changes->>'alt_phone',
    age=(p_changes->>'age')::int, address=p_changes->>'address', gravida=(p_changes->>'gravida')::int, para=(p_changes->>'para')::int,
    blood_group=p_changes->>'blood_group', rh_negative=new_rh, lmp=new_lmp, edd=(p_changes->>'edd')::date, edd_source=p_changes->>'edd_source',
    obstetric_questionnaire=case when p_changes ? 'obstetric_questionnaire' then nullif(p_changes->'obstetric_questionnaire','null'::jsonb) else old_patient.obstetric_questionnaire end,
    updated_at=now()
    where id=p_patient_id and clinic_id=c;
  if not found then raise exception 'Patient update failed'; end if;
  if old_patient.status <> 'active' or old_patient.pregnancy_status <> 'active' or (old_patient.lmp is not distinct from new_lmp and old_patient.rh_negative is not distinct from new_rh) then return; end if;
  select id into strict template from public.schedule_templates where clinic_id=c and is_default;
  if not exists(select 1 from public.schedule_template_items where template_id=template) then raise exception 'Default clinical schedule unavailable'; end if;
  for item in select * from public.schedule_template_items where template_id=template and (condition is distinct from 'rh_negative' or new_rh) loop
    date_from := new_lmp + round(item.window_start_week * 7)::int;
    date_to := new_lmp + round(item.window_end_week * 7)::int;
    if date_to < date_from then raise exception 'Invalid clinical schedule window'; end if;
    if exists(select 1 from public.care_events where patient_id=p_patient_id and clinic_id=c and template_item_id=item.id) then
      update public.care_events set due_from=date_from,due_to=date_to,skipped_reason=case when date_to < registered_ist then 'late_booking' else null end
        where patient_id=p_patient_id and clinic_id=c and template_item_id=item.id and completed_at is null and (skipped_reason is null or skipped_reason in ('late_booking','no_longer_applicable'));
    else
      insert into public.care_events(clinic_id,patient_id,template_item_id,name,kind,due_from,due_to,skipped_reason)
        values(c,p_patient_id,item.id,item.name,item.kind,date_from,date_to,case when date_to < registered_ist then 'late_booking' else null end);
    end if;
  end loop;
  update public.care_events e set skipped_reason='no_longer_applicable'
    where e.patient_id=p_patient_id and e.clinic_id=c and e.completed_at is null and e.template_item_id is not null
      and (e.skipped_reason is null or e.skipped_reason='late_booking')
      and not exists(select 1 from public.schedule_template_items i where i.id=e.template_item_id and i.template_id=template and (i.condition is distinct from 'rh_negative' or new_rh));
end $$;
revoke all on function public.update_patient_and_schedule(uuid,timestamptz,jsonb) from public,anon;
grant execute on function public.update_patient_and_schedule(uuid,timestamptz,jsonb) to authenticated;
