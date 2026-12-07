-- Keep a linked clinical document with its patient. The existing FK may
-- detach the document only when the referenced patient has been deleted.
create or replace function private.guard_document_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.clinic_id is distinct from old.clinic_id or new.storage_path is distinct from old.storage_path then
    raise exception 'Document storage identity is immutable' using errcode = '23514';
  end if;
  if old.patient_id is not null and new.patient_id is distinct from old.patient_id and (
    new.patient_id is not null or exists (select 1 from public.patients where id = old.patient_id)
  ) then
    raise exception 'Document patient link is immutable' using errcode = '23514';
  end if;
  if new.patient_id is distinct from old.patient_id or new.ocr_status is distinct from old.ocr_status then
    new.ocr_reviewed_at := null;
    new.ocr_reviewed_by := null;
  end if;
  if new.ocr_reviewed_by is null then
    new.ocr_reviewed_at := null;
  end if;
  if new.ocr_reviewed_at is not null and new.ocr_status <> 'done' then
    raise exception 'Completed extraction required for review' using errcode = '23514';
  end if;
  return new;
end $$;

-- Apply the same allow-list to direct uploads to the private documents bucket.
update storage.buckets
set allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png']
where id = 'documents';
