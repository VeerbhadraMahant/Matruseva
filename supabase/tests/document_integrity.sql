-- Run as postgres against a migrated disposable LOCAL database. All fixtures roll back.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email) values ('a0000000-0000-4000-8000-000000000001','rollback-test@example.invalid');
insert into public.clinics(id,name) values ('a0000000-0000-4000-8000-000000000002','Synthetic rollback clinic');
insert into public.profiles(id,clinic_id,full_name,role) values ('a0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000002','Synthetic doctor','doctor');
insert into public.patients(id,clinic_id,name) values ('a0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000002','Synthetic patient');
insert into public.care_events(id,clinic_id,patient_id,name,kind,due_from,due_to) values ('a0000000-0000-4000-8000-000000000004','a0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000003','Synthetic event','test',current_date,current_date);
insert into public.documents(id,clinic_id,doc_type,source,storage_path) values ('a0000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000002','other','pdf','a0000000-0000-4000-8000-000000000002/inbox/synthetic.pdf');
create function pg_temp.inject_event_failure() returns trigger language plpgsql as $$ begin if new.id='a0000000-0000-4000-8000-000000000004' then raise exception 'simulated event write failure'; end if; return new; end $$;
create trigger inject_event_failure before update on public.care_events for each row execute function pg_temp.inject_event_failure();
select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
  begin
    perform public.assign_document_atomic('a0000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000003','report',current_date,'a0000000-0000-4000-8000-000000000004');
    raise exception 'expected injected failure did not occur';
  exception when others then
    if sqlerrm <> 'simulated event write failure' then raise; end if;
  end;
  if not exists(select 1 from public.documents where id='a0000000-0000-4000-8000-000000000005' and patient_id is null and care_event_id is null and doc_type='other') then raise exception 'partial document update'; end if;
  if not exists(select 1 from public.care_events where id='a0000000-0000-4000-8000-000000000004' and document_id is null and completed_at is null) then raise exception 'partial care event update'; end if;
end $$;
reset role;
drop trigger inject_event_failure on public.care_events;
set local role authenticated;
select public.assign_document_atomic('a0000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000003','report',current_date,'a0000000-0000-4000-8000-000000000004');
do $$ begin
  if not exists(select 1 from public.documents where id='a0000000-0000-4000-8000-000000000005' and care_event_id='a0000000-0000-4000-8000-000000000004') or not exists(select 1 from public.care_events where id='a0000000-0000-4000-8000-000000000004' and document_id='a0000000-0000-4000-8000-000000000005' and completed_at is not null) then raise exception 'successful transaction incomplete'; end if;
end $$;
-- No default template was installed for this synthetic clinic. Changing dating must roll back the patient update.
do $$ declare stamp timestamptz; before_lmp date; begin
  select updated_at,lmp into stamp,before_lmp from public.patients where id='a0000000-0000-4000-8000-000000000003';
  begin
    perform public.update_patient_and_schedule('a0000000-0000-4000-8000-000000000003', stamp,
      jsonb_build_object('name','Synthetic changed name','lmp',(current_date-70)::text,'edd',(current_date+210)::text,'edd_source','lmp','rh_negative',false));
    raise exception 'expected missing template failure';
  exception when no_data_found then null;
  end;
  if not exists(select 1 from public.patients where id='a0000000-0000-4000-8000-000000000003' and name='Synthetic patient' and lmp is not distinct from before_lmp and updated_at=stamp) then raise exception 'partial dating update'; end if;
end $$;
reset role;
insert into public.schedule_templates(id,clinic_id)
values ('a0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000002');
insert into public.schedule_template_items(template_id,code,name,kind,window_start_week,window_end_week)
values
  ('a0000000-0000-4000-8000-000000000006','qa-missed','Synthetic already missed','test',1,1),
  ('a0000000-0000-4000-8000-000000000006','qa-overdue','Synthetic now overdue','test',5,5);
update public.patients set created_at=now()-interval '20 days' where id='a0000000-0000-4000-8000-000000000003';
set local role authenticated;
do $$
declare
  stamp timestamptz;
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  patient_id uuid := 'a0000000-0000-4000-8000-000000000003';
  changes jsonb := jsonb_build_object('name','Synthetic patient','lmp',(today_ist-42)::text,
    'edd',(today_ist+238)::text,'edd_source','lmp','rh_negative',false);
begin
  select updated_at into stamp from public.patients where id=patient_id;
  begin
    perform public.update_patient_and_schedule(patient_id, stamp, changes || jsonb_build_object('lmp',today_ist+1));
    raise exception 'accepted a future LMP';
  exception when raise_exception then
    if sqlerrm <> 'Valid patient data required' then raise; end if;
  end;
  perform public.update_patient_and_schedule(patient_id, stamp, changes);
  if not exists(select 1 from public.care_event_status where name='Synthetic already missed' and skipped_reason='late_booking')
    then raise exception 'lost the registration-time missed status'; end if;
  if not exists(select 1 from public.care_event_status where name='Synthetic now overdue' and status='overdue' and skipped_reason is null)
    then raise exception 'redating hid an overdue event'; end if;
end $$;
reset role;
rollback;

-- Check the database behavior with two clinics and signed-in role claims.
begin;
insert into auth.users(id,email) values
  ('b0000000-0000-4000-8000-000000000001','doctor-policy@example.invalid'),
  ('b0000000-0000-4000-8000-000000000002','staff-policy@example.invalid'),
  ('b0000000-0000-4000-8000-000000000003','second-clinic-policy@example.invalid');
insert into public.clinics(id,name) values
  ('b0000000-0000-4000-8000-000000000010','Synthetic clinic A'),
  ('b0000000-0000-4000-8000-000000000020','Synthetic clinic B');
insert into public.profiles(id,clinic_id,full_name,role) values
  ('b0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000010','Synthetic doctor A','doctor'),
  ('b0000000-0000-4000-8000-000000000002','b0000000-0000-4000-8000-000000000010','Synthetic staff A','staff'),
  ('b0000000-0000-4000-8000-000000000003','b0000000-0000-4000-8000-000000000020','Synthetic doctor B','doctor');
insert into public.patients(id,clinic_id,name) values
  ('b0000000-0000-4000-8000-000000000011','b0000000-0000-4000-8000-000000000010','Synthetic patient A'),
  ('b0000000-0000-4000-8000-000000000012','b0000000-0000-4000-8000-000000000010','Synthetic patient A2'),
  ('b0000000-0000-4000-8000-000000000021','b0000000-0000-4000-8000-000000000020','Synthetic patient B');
insert into public.documents(id,clinic_id,patient_id,doc_type,source,storage_path,ocr_text,ocr_status,ocr_pages) values
  ('b0000000-0000-4000-8000-000000000013','b0000000-0000-4000-8000-000000000010','b0000000-0000-4000-8000-000000000011',
   'report','pdf','b0000000-0000-4000-8000-000000000010/reports/synthetic.pdf','Synthetic extraction','done',
   '{"totalPages":1,"processedPages":1,"failedPages":[],"pages":[{"page":1,"status":"review","text":"Synthetic extraction","confidence":null}]}');

select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"b0000000-0000-4000-8000-000000000001"}',true);
set local role authenticated;
do $$
begin
  if exists(select 1 from public.patients where id='b0000000-0000-4000-8000-000000000021') then
    raise exception 'Clinic B patient visible to clinic A';
  end if;
  update public.documents set ocr_reviewed_at=now(), ocr_reviewed_by=auth.uid()
    where id='b0000000-0000-4000-8000-000000000013';
  if not found then raise exception 'Doctor could not access own clinic document'; end if;
  if not exists(select 1 from public.documents where id='b0000000-0000-4000-8000-000000000013' and ocr_reviewed_at is not null and ocr_reviewed_by=auth.uid()) then
    raise exception 'Doctor review was not recorded';
  end if;
  begin
    update public.documents set patient_id='b0000000-0000-4000-8000-000000000012'
      where id='b0000000-0000-4000-8000-000000000013';
    raise exception 'Patient reassignment was unexpectedly allowed';
  exception when check_violation then
    if sqlerrm <> 'Document patient link is immutable' then raise; end if;
  end;
  begin
    update public.documents set storage_path='b0000000-0000-4000-8000-000000000010/reports/another.pdf'
      where id='b0000000-0000-4000-8000-000000000013';
    raise exception 'Storage reassignment was unexpectedly allowed';
  exception when check_violation then
    if sqlerrm <> 'Document storage identity is immutable' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"b0000000-0000-4000-8000-000000000002"}',true);
do $$
begin
  update public.profiles set full_name='Synthetic staff A (updated)' where id=auth.uid();
  if not found then raise exception 'Legitimate profile update was unexpectedly blocked'; end if;
  begin
    update public.profiles set role='doctor' where id=auth.uid();
    raise exception 'Profile role guard did not reject the update';
  exception when raise_exception then
    if sqlerrm <> 'Profile identity and role are immutable through authenticated updates' then raise; end if;
  end;
  update public.documents set ocr_text='Synthetic replacement text'
    where id='b0000000-0000-4000-8000-000000000013';
  if not found then raise exception 'Staff could not update own clinic extraction'; end if;
  if not exists(select 1 from public.documents where id='b0000000-0000-4000-8000-000000000013' and ocr_reviewed_at is null and ocr_reviewed_by is null) then
    raise exception 'Changed extraction retained previous review';
  end if;
  begin
    update public.documents set ocr_reviewed_at=now(), ocr_reviewed_by=auth.uid()
      where id='b0000000-0000-4000-8000-000000000013';
    raise exception 'Staff review was unexpectedly allowed';
  exception when raise_exception then
    if sqlerrm <> 'Doctor review required' then raise; end if;
  end;
end $$;
reset role;

set local role anon;
do $$
begin
  if has_function_privilege(current_user, 'public.assign_document_atomic(uuid,uuid,text,date,uuid)', 'EXECUTE') then
    raise exception 'Anonymous role can execute document assignment';
  end if;
end $$;
reset role;
rollback;
