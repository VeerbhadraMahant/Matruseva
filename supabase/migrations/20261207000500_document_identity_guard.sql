-- A document's original object must not be swapped through a direct authenticated update.
-- Existing duplicate paths cause the migration to fail, requiring manual reconciliation.
create unique index documents_storage_path_unique on public.documents(storage_path);
create function private.guard_document_identity() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.clinic_id is distinct from old.clinic_id or new.storage_path is distinct from old.storage_path then
    raise exception 'Document storage identity is immutable';
  end if;
  if new.patient_id is distinct from old.patient_id or new.ocr_status is distinct from old.ocr_status then
    new.ocr_reviewed_at := null;
    new.ocr_reviewed_by := null;
  end if;
  if new.ocr_reviewed_at is not null and new.ocr_status <> 'done' then
    raise exception 'Completed extraction required for review';
  end if;
  return new;
end $$;
-- Trigger name sorts before guard_document_review, so invalidation precedes review checks.
create trigger guard_document_identity before update on public.documents for each row execute function private.guard_document_identity();
