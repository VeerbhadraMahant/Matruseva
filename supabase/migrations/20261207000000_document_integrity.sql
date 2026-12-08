-- Atomic document assignment. Invoker privileges + existing RLS remain in force.
alter table public.patients add column asha_name text, add column asha_phone text;

create function public.assign_document_atomic(p_document_id uuid, p_patient_id uuid, p_doc_type text, p_doc_date date, p_care_event_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare c uuid := private.current_clinic_id(); old_event uuid; old_patient uuid;
begin
  if c is null then raise exception 'Clinic required'; end if;
  perform 1 from public.patients where id = p_patient_id and clinic_id = c for update;
  if not found then raise exception 'Patient unavailable'; end if;
  select care_event_id, patient_id into old_event, old_patient from public.documents where id = p_document_id and clinic_id = c for update;
  if not found then raise exception 'Document unavailable'; end if;
  if old_patient is not null and old_patient is distinct from p_patient_id then raise exception 'Document already belongs to another patient'; end if;
  -- Do not silently move already linked clinical evidence or reverse a completed event.
  if old_event is not null and (old_event is distinct from p_care_event_id or old_patient is distinct from p_patient_id) then
    raise exception 'Document already linked to a care event';
  end if;
  if p_care_event_id is not null then
    perform 1 from public.care_events where id = p_care_event_id and patient_id = p_patient_id and clinic_id = c
      and skipped_reason is null and (completed_at is null or document_id = p_document_id)
      and (document_id is null or document_id = p_document_id) for update;
    if not found then raise exception 'Care event unavailable or already completed'; end if;
  end if;
  update public.documents set patient_id = p_patient_id, doc_type = p_doc_type, doc_date = p_doc_date, care_event_id = p_care_event_id
    where id = p_document_id and clinic_id = c;
  if not found then raise exception 'Document update failed'; end if;
  if p_care_event_id is not null then
    update public.care_events set completed_at = coalesce(completed_at, now()), document_id = p_document_id
      where id = p_care_event_id and patient_id = p_patient_id and clinic_id = c;
    if not found then raise exception 'Care event update failed'; end if;
  end if;
end $$;
revoke all on function public.assign_document_atomic(uuid,uuid,text,date,uuid) from public, anon;
grant execute on function public.assign_document_atomic(uuid,uuid,text,date,uuid) to authenticated;

-- Durable cleanup queue: created atomically with row deletion; storage API must remove bytes.
create table public.document_cleanup (
  clinic_id uuid not null references public.clinics(id),
  storage_path text not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, storage_path),
  check (split_part(storage_path, '/', 1) = clinic_id::text)
);
alter table public.document_cleanup enable row level security;
create policy cleanup_select on public.document_cleanup for select to authenticated using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));
create policy cleanup_insert on public.document_cleanup for insert to authenticated with check (clinic_id = (select private.current_clinic_id()));
create policy cleanup_delete on public.document_cleanup for delete to authenticated using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

create function public.delete_document_queued(p_document_id uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare c uuid := private.current_clinic_id(); path text;
begin
  if c is null or not coalesce(private.is_doctor(), false) then raise exception 'Doctor required'; end if;
  select storage_path into path from public.documents where id = p_document_id and clinic_id = c for update;
  if not found then raise exception 'Document unavailable'; end if;
  -- If this fails, the row is not deleted.
  insert into public.document_cleanup(clinic_id,storage_path) values(c,path) on conflict do nothing;
  delete from public.documents where id = p_document_id and clinic_id = c;
  if not found then raise exception 'Document deletion failed'; end if;
  return path;
end $$;
revoke all on function public.delete_document_queued(uuid) from public, anon;
grant execute on function public.delete_document_queued(uuid) to authenticated;
