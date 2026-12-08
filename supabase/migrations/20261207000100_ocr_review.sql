alter table public.documents add column ocr_pages jsonb, add column ocr_reviewed_at timestamptz, add column ocr_reviewed_by uuid references public.profiles(id) on delete set null;
-- Existing OCR has no trustworthy page coverage or human confirmation.
update public.documents set ocr_status = 'failed' where ocr_status = 'done';
