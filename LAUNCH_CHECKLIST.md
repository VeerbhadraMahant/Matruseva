# Matru Seva — local doctor-testing checklist

**NO-GO for clinical use.** The active gate and observed local checks are in [release readiness](RELEASE_READINESS.md). Use synthetic records for acceptance. Preserve the original database and test restoration of an encrypted backup before an approved migration.

## 1. Architecture decision

Keep Supabase/PostgreSQL, preferably the **local Supabase CLI + Docker stack** for controlled doctor testing. The existing application depends on PostgreSQL RLS, Auth, views, functions and private Storage. SQLite is not a drop-in replacement, and bare PostgreSQL would require replacing the auth and storage APIs. Hosted Supabase can still store PHI off-device even when AI is local. Free-tier projects may pause or hit limits; confirm the current plan and availability policy separately before any clinical deployment. No account or hosted database was inspected in this offline session.

- App, Ollama, optional local speech/OCR services and local Supabase run on the same trusted machine. Loopback URLs are intentionally restricted. `localhost` in a hosted/serverless function refers to that host, not the doctor's laptop. This build is not designed for Vercel cloud inference.
- Use encrypted disks, restricted OS accounts, backups, firewall and screen lock. Do not expose Ollama or raw local services to a LAN/public interface. For multi-device testing, configure authenticated HTTPS access to the app and review the deployment separately.
- Supabase anon key is public by design; service-role key remains server-only. Set `DEMO_MODE` off for clinic use. Never upload real records to demo mode. No public documents bucket. Use clinic-specific paths and signed URLs. Verify RLS isolation, staff/doctor permissions and invitation workflows. The new trigger guards profile identity/roles against direct authenticated updates.
- Disable outbound WhatsApp and public listen links until explicit patient consent, retention policy and data sharing assessment are approved. These are communication integrations, not AI/OCR; their optional credentials still exist. Browser text-to-speech is limited to installed local voices. Clear old service-worker caches and browser local data on shared devices; review pending offline queues before clearing them. A fresh browser profile is recommended.

## 2. Configure local services

On a connected preparation machine, install the required Node version (CI uses 22), dependencies from lockfile, Supabase CLI, Docker and Ollama. Obtain local model weights before disconnecting. Intended configured model tags (model availability/hardware requirements not verified offline):

```sh
ollama pull qwen2.5:7b
ollama pull glm-ocr
ollama serve
```

Use `.env.example` as the configuration template, not as an actual credentials file. Set `LOCAL_LLM_URL=http://localhost:11434`, `LOCAL_LLM_MODEL=qwen2.5:7b`, `LOCAL_OCR_MODEL=glm-ocr`. Verify `/api/tags` shows the configured models and a test inference responds with the expected strict JSON. If the OCR model is unavailable or fails JSON extraction, use a local service at `LOCAL_OCR_URL=http://127.0.0.1:8081` implementing `POST /ocr` multipart `file` → `{ "text": "..." }`, or browser Tesseract. No external model fallback. Do not sign in to Ollama cloud, use only downloaded local model weights, disable cloud features in the installed Ollama version, and firewall inference processes against outbound network access. Loopback alone cannot certify that an independently configured service is offline.

Browser OCR files are produced by `npm run ocr:assets`, which runs automatically before `npm run build` (npm `prebuild`). It copies the matching `tesseract.js` worker and `tesseract.js-core` WASM from `node_modules` into `public/ocr-assets/` and downloads the checksummed uncompressed `.traineddata` language files into `public/ocr-assets/lang/` (see `lib/ocr.ts`, which loads them with `gzip: false`). The assets are gitignored and excluded from the service-worker precache. For a `next dev` session or an offline test machine, run `npm run ocr:assets` once while online. If the assets are absent, the UI should show failed pages, not successful extraction.

Optional local speech: run a Whisper-compatible HTTP server at `http://127.0.0.1:8080` implementing `POST /v1/audio/transcriptions` multipart file/model → `{ "text": "..." }`, set `LOCAL_STT_URL` and matching `LOCAL_STT_MODEL` (example `whisper-large-v3`). Install its model weights on the preparation machine. Generate `CONSULT_JOB_SECRET` with at least 32 random characters and keep it server-only. It is a signing secret, not a cloud key. Consultation recordings use a single-process in-memory job store; drafts are lost on restart and speaker/timestamps are not supplied by the local plain-text speech API. Use manual notes if unavailable. Do not use multiple application workers for this recorder.

## 3. Database migrations (in timestamp order)

Apply to a **fresh disposable local Supabase project first**, with `supabase start` and `supabase db reset` only against that disposable database; never reset a live database. For an existing database, inspect migration history and apply only pending migrations using your approved Supabase migration workflow. Keep migration order; the six new migrations build on the original schema. Regenerate database types locally after migration and compare with the manually updated `lib/supabase/types.ts`. Review grants, policies and constraints and inspect pre-existing orphan/incorrect linkage records.

- `supabase/migrations/20260924231336_matrusetu_schema.sql`
- `supabase/migrations/20260924232303_rls_policy_perf.sql`
- `supabase/migrations/20260924234250_ist_today.sql`
- `supabase/migrations/20260925000359_documents_storage.sql`
- `supabase/migrations/20261002000000_pregnancy_closure.sql`
- `supabase/migrations/20261104000000_latest_visits_view.sql`
- `supabase/migrations/20261105000000_client_request_id.sql`
- `supabase/migrations/20261106000000_patient_clinic_check.sql`
- `supabase/migrations/20261122000000_patient_obstetric_questionnaire.sql`
- `supabase/migrations/20261125000000_contact_reminder_outcome.sql`
- `supabase/migrations/20261126000000_atomic_registration_person_link.sql`
- `supabase/migrations/20261126000100_patient_contact_summary.sql`
- `supabase/migrations/20261126000200_harden_security_definer_functions.sql`
- `supabase/migrations/20261127000000_doctor_professional_details.sql`
- `supabase/migrations/20261128000000_postnatal_care.sql`
- `supabase/migrations/20261207000000_document_integrity.sql`
- `supabase/migrations/20261207000100_ocr_review.sql`
- `supabase/migrations/20261207000200_nutrition_plans.sql`
- `supabase/migrations/20261207000300_clinical_access_guards.sql`
- `supabase/migrations/20261207000400_atomic_patient_schedule.sql`
- `supabase/migrations/20261207000500_document_identity_guard.sql`

The new migration 20261207000000 provides atomic document assignment, nullable ASHA details and durable cleanup queue; 20261207000100 adds page coverage and review state and marks legacy OCR for retry; 20261207000200 creates reviewed nutrition-plan history; 20261207000300 adds access/link/review guards and protects referenced storage objects; 20261207000400 updates patient dating and the derived schedule in one transaction. 20261207000500 protects storage identity and invalidates stale OCR review; duplicate existing paths must be reconciled before the unique index can be applied. Verify that the existing SQL does not conflict with these migrations on the target DB. The cleanup queue must be actively monitored; if the DB is unreachable during compensation, logs may be the only record of an orphan. Never manually delete a referenced object. Reconcile existing storage objects against document rows and queue entries under authorized clinic administration.

## 4. Verification gate (run locally, not executed in this offline session)

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run db:validate
npm run test:e2e
```

Use the existing Playwright setup and synthetic demo fixtures as documented in `e2e/README.md`. Confirm the actual production build and local database integration in addition to unit tests. In particular:

1. Fresh patient with no history or labs: no fabricated findings, no fake ASHA contact; null Hb never treated as anemia/normal. Database read error must block risk/print. Verify staff cannot elevate their own role, move clinic or alter another clinic's record.
2. Run the rollback integration test (see `supabase/tests/document_integrity.sql`) against disposable local Supabase with synthetic fixtures. Simulate storage success then DB failure and a lost response after successful DB commit. Verify either object removed or queued, no live referenced file deleted. Test role/clinic checks and cleanup retry.
3. Upload a 3-page mixed scan/text PDF. Simulate failure on page 2 and confirm all three page states appear and the third page is not dropped. Confirm review disabled until failed pages are resolved, and re-OCR invalidates approval. Review extracted values against original; never write OCR values automatically into vitals. TIFF, animated and unsupported images need conversion to PDF rather than a first-frame-only read. Verify assets and multiple languages on the actual browser.
4. Disconnect Ollama: deterministic general nutrition draft is clearly labeled and missing Hb stays null. Doctor must edit/approve and save; staff cannot save or share unreviewed output. Reopen saved plan. Test online valid/invalid JSON, timeouts, concurrency and local-only routing. Doctor must validate every suggested food, language and clinical warning. Never use the model to diagnose or prescribe.
5. Print normal synthetic case to A4 portrait at 100% with browser header/footer disabled. Confirm one page, margins 10mm, no nav, no hidden overflow. Test long names, translated content, long risk lists and multiple overdue events: full on-screen chart remains authoritative; if long content needs another page, do not shrink or clip it into one. Exactly one page for every arbitrary input cannot be guaranteed without discarding or restricting information. Test actual printer and PDF driver.
6. Validate auth redirects vs API JSON errors, local model health, storage RLS and signed URL expiry, network outage, offline queues, legacy service-worker cache clearing, DB rollback, and all previously unreviewed workflows. Get clinical protocol and privacy review before real-patient testing.

## 5. What to tell participating doctors

This is a supervised test build using synthetic/de-identified cases. AI-assisted notes, OCR, and nutrition are drafts, not diagnoses or treatment recommendations. Compare every extracted field with original reports, correct errors, and explicitly confirm before copying or saving. Missing values mean not recorded. Follow-up status is not clinical risk status. The printable summary is not a complete chart; consult original reports, full visits, and source records. Report errors with synthetic record IDs; do not send screenshots of patient data over personal messaging. Do not use this app for emergencies or clinical decisions until the release owner and treating clinicians formally sign off.

## Live verification checkpoint

See [release readiness](RELEASE_READINESS.md) for the active checklist and [QA verification](QA_VERIFICATION.md) for exit codes. Browser OCR assets are prepared with `npm run ocr:assets` after a clean install. It installs the matching worker and WASM from the lockfile and checks pinned English, Hindi and Marathi language data. Deploy the prepared assets with the application; clinical use does not fetch them from a CDN.

Keep NEXT_PUBLIC_ENABLE_PATIENT_SHARING and ENABLE_WHATSAPP_WEBHOOK at 0 while consent, patient identity, retention and privacy approval remain open. The public flag is resolved at build time. For production smoke testing use only the isolated synthetic database and local inference. See the database and doctor testing guides before release.
