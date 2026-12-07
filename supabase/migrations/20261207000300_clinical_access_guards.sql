-- Prevent authenticated self-service changes to identity/privilege columns.
create function private.guard_profile_identity() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and (new.role is distinct from old.role or new.clinic_id is distinct from old.clinic_id or new.id is distinct from old.id) then
    raise exception 'Profile identity and role are immutable through authenticated updates';
  end if;
  return new;
end $$;
create trigger guard_profile_identity before update on public.profiles for each row execute function private.guard_profile_identity();

-- All browser OCR is unverified. Prevent staff from forging doctor review and invalidate reviews on edits.
create function private.guard_document_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.ocr_reviewed_at is not null or new.ocr_reviewed_by is not null then raise exception 'Review only after extraction'; end if;
  else
    if new.ocr_text is distinct from old.ocr_text or new.ocr_pages is distinct from old.ocr_pages then
      new.ocr_reviewed_at := null; new.ocr_reviewed_by := null;
    elsif new.ocr_reviewed_at is distinct from old.ocr_reviewed_at or new.ocr_reviewed_by is distinct from old.ocr_reviewed_by then
      if new.ocr_reviewed_at is not null and (not coalesce(private.is_doctor(),false) or new.ocr_reviewed_by is distinct from auth.uid()) then raise exception 'Doctor review required'; end if;
      if new.ocr_reviewed_at is not null then
        if new.ocr_pages is null or jsonb_typeof(new.ocr_pages->'pages') is distinct from 'array' or jsonb_typeof(new.ocr_pages->'failedPages') is distinct from 'array' then raise exception 'Page coverage required'; end if;
        if jsonb_array_length(new.ocr_pages->'pages') = 0 or jsonb_array_length(new.ocr_pages->'failedPages') <> 0 or (new.ocr_pages->>'totalPages')::int is distinct from jsonb_array_length(new.ocr_pages->'pages') or (new.ocr_pages->>'processedPages')::int is distinct from jsonb_array_length(new.ocr_pages->'pages') then raise exception 'Incomplete page coverage'; end if;
        if exists (select 1 from jsonb_array_elements(new.ocr_pages->'pages') with ordinality as e(p,n) where (p->>'page')::int is distinct from n::int or coalesce(p->>'status','') not in ('read','review') or nullif(trim(p->>'text'),'') is null) then raise exception 'Incomplete or invalid page extraction'; end if;
      end if;
    end if;
  end if;
  if split_part(new.storage_path,'/',1) <> new.clinic_id::text then raise exception 'Storage path does not belong to clinic'; end if;
  if new.care_event_id is not null and not exists (select 1 from public.care_events e where e.id = new.care_event_id and e.clinic_id = new.clinic_id and e.patient_id = new.patient_id) then raise exception 'Care event ownership mismatch'; end if;
  return new;
end $$;
create trigger guard_document_review before insert or update on public.documents for each row execute function private.guard_document_review();

create function private.guard_event_document() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.document_id is not null and not exists (select 1 from public.documents d where d.id = new.document_id and d.clinic_id = new.clinic_id and d.patient_id = new.patient_id) then raise exception 'Document ownership mismatch'; end if;
  return new;
end $$;
create trigger guard_event_document before insert or update on public.care_events for each row execute function private.guard_event_document();

-- Storage deletion via authenticated API is only for paths without a live document record.
-- Compensating upload rollback and queued deletes both satisfy this condition.
drop policy documents_bucket_delete on storage.objects;
create policy documents_bucket_delete on storage.objects for delete to authenticated using (
  bucket_id = 'documents' and (storage.foldername(name))[1] = (select private.current_clinic_id())::text
  and not exists (select 1 from public.documents d where d.storage_path = storage.objects.name and d.clinic_id = (select private.current_clinic_id()))
);

-- Direct authenticated row deletes must also enqueue cleanup, not just the RPC.
create function private.queue_document_delete() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    insert into public.document_cleanup(clinic_id,storage_path) values(old.clinic_id,old.storage_path) on conflict do nothing;
  end if;
  return old;
end $$;
create trigger queue_document_delete before delete on public.documents for each row execute function private.queue_document_delete();
