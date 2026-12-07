# Matru Seva — pre-doctor QA audit

The original report below records the findings at the audited commit. The isolated integration and follow-up results are in [QA verification](QA_VERIFICATION.md) and [release readiness](RELEASE_READINESS.md).

## Integrated follow-up findings

| Priority | Finding | Correction |
| --- | --- | --- |
| P0 | Visit-entry alert translations included fixed drug dosages and treatment instructions tied to entered measurements. | `lib/i18n/messages/visits.ts` now identifies the reading and directs staff to verification or the clinic's assessment protocol in each supported language. The visit browser test checks a critical synthetic reading. |
| P0 | Today could display zero activity counts from failed reads and silently omit failed postnatal follow-up. | `app/(app)/today/page.tsx` now shows distinct unavailable states while preserving the worklist. Component tests cover failed and successful reads. |
| P1 | The demo patient detail helper could return a different fixture for an unknown ID. New demo intake also stored invented demographics and visit defaults. | `lib/demo-data.ts` now returns a missing-record result and preserves unrecorded data. The synthetic seed retains explicit demonstration fixtures. |
| P2 | The chart and dossier did not distinguish missed late-booking events from other skipped items. | The patient routes now pass the recorded reason to the chart, timeline and dossier labels. The Supabase browser case checks the ledger values and the displayed statuses. |
| P2 | Selected obstetric button states and scrollable chart regions were inaccessible in some keyboard and screen-reader flows. | The questionnaire announces pressed state, and the patient timeline and tables expose named keyboard-focusable scroll regions. The adjusted questionnaire contrast and affected mobile surfaces passed the settled axe scans. |

**Disposition: NO-GO for real patient data. Partial source audit, not completed end-to-end.**

Repository: https://github.com/madhavzanwar/Matruseva ; main at `86588a8c9c88acfafbeefb70585aac1531760699` (GitHub branch/tree response). No source edits, commits, pushes, database changes or external clinical requests were made. This report is local only.

## 1. Scope and verification limitations

Git clone into `/mnt/data/Matruseva` attempted; exit 128: `fatal: unable to access 'https://github.com/madhavzanwar/Matruseva.git/': Could not resolve host: github.com`. GitHub connector returned the recursive tree without truncation and selected source files. Full checkout, complete per-file reading, dependency installation and runtime validation were not achieved. Some connector reads used main rather than the pinned SHA; main was confirmed at the stated SHA during the review. No feature is certified WORKING. UNVERIFIED is an additional evidence status, not a claim of a defect. Severity is a proposed release triage based on clinical impact; findings are static unless explicitly stated otherwise.

## 2. Feature status and traces

| Feature | Status | Source trace / evidence boundary |
|---|---|---|
| Clinical dossier / one-page summary | BROKEN (clinical correctness) | `app/(app)/patients/[id]/report/page.tsx:66–188` reads patients, care events, visits and risk, calls `getPatientObstetricData`, passes results to `OnePagePatientReport`; fabricated history and diagnostics enter real report. |
| Print / browser PDF | PARTIALLY WORKING | `components/OnePagePatientReport.tsx:95–96,494,589,622` calls window.print and truncates content; `app/globals.css:239–279` has print rules including multipage report. Physical page count/layout untested. |
| Nutrition / diet counseling | PARTIALLY WORKING | `components/NutritionDietModalBody.tsx:22–105,125–155,214–250`: props → local language, Hb and trimester branching → static advice → WhatsApp URL or clipboard. No persistence or AI call in this component. Upstream patient-prop mapping unverified. |
| Scan / upload reports and prescriptions | PARTIALLY WORKING | `components/DocumentUploader.tsx:76–145`: prepare → storage upload → documents insert pending → OCR → `lib/ocrSave.ts:8–20` updates row. Prescription-specific accuracy not verified. |
| Cloud handwriting OCR | EXTERNAL API DEPENDENT | `lib/ocr.ts:160–173,223–239` → `app/api/ocr/route.ts:12–33` → `lib/sarvamDocs.ts:17–68` Sarvam key, submit/poll/results → text. Partial results not distinguished. |
| Local image / PDF OCR | PARTIALLY WORKING | `lib/ocr.ts:181–239`: PDF text layer, cloud fallback, first-page-only Tesseract; images cloud then Tesseract. |
| OCR retry | UNVERIFIED | `lib/ocrSave.ts:24–43` fetch stored URL → OCR → save; checks response and updated row. UI trigger not traced. |
| Document assignment / event completion | PARTIALLY WORKING | `app/(app)/documents/actions.ts:75–117` validates form → two separate writes → revalidation. |
| Document deletion | PARTIALLY WORKING | `app/(app)/documents/actions.ts:171–244` doctor check → DB delete → storage remove; orphan risk. |
| Authentication/profile routing | PARTIALLY WORKING | `lib/auth.ts:28–61` demo opt-in or claims → profile lookup → redirects; error conflated with no profile. Login/signup/reset/OAuth/invite flows not fully traced. |
| Voice vitals | EXTERNAL API DEPENDENT | `app/api/voice-vitals/route.ts:8–27` auth → audio/lang checks → Sarvam transcription; downstream confirmation/save unverified. |
| Consultation audio scribe | EXTERNAL API DEPENDENT | `app/api/consultations/upload/route.ts:9–31` auth → job token/clinic check → audio part → provider upload; final extraction and persistence unverified. |
| Visit recording | UNVERIFIED | `app/(app)/patients/[id]/actions.ts:112–182` validation → visits insert / duplicate request handling. UI and DB execution unverified. |
| Care-event completion / undo | UNVERIFIED | Same actions file:43–85, clinic filter and update-result check present. |
| Pregnancy closure / delivery | UNVERIFIED | Same actions file:198–322, validation → patient lookup → record_delivery RPC; migration execution unverified. |
| Patient edit | UNVERIFIED | Same actions file:344–553; validation, patient read/update and schedule operations; consistency not fully traced. |
| Mother audio link | UNVERIFIED | Same actions file:566–597 validates language, clinic-scoped patient and generates token URL; playback not traced. |
| Remaining discovered feature surfaces | UNVERIFIED | Today dashboard/worklist, OPD, patient registration/list/detail, QR scanner, vitals trends, timeline, health card, split-screen workspace, call queue/contact outcomes, WhatsApp bot/webhook, postnatal mother/baby visits and summary, staff/settings/protocols, language switch, offline queue/PWA, marketing/landing. Identified by repository tree only; no end-to-end claims. |

## 3. Ranked findings

### P0 — block doctor use

**P0-01 Fabricated clinical diagnostics and history in live patient reports.** `app/(app)/patients/[id]/report/page.tsx:122–129,182–184`; `lib/obstetricReportData.ts:442–550`. The same helper is invoked in real and demo paths. It uses demo records or generates plausible but invented scan dates, fetal metrics, normal findings, Hb, lab results, previous delivery and negative family history. Even when questionnaire exists, `scans: baseData.scans` survives (454–458). No real document lookup in report queries (66–80). A clinician could mistake synthetic normal results for actual evidence. Remove synthetic fallback from live path; use verified patient-linked data or explicit unknown/not available. Test both modes and print.

**P0-02 Invented hemoglobin and gestational trimester in counseling.** `components/NutritionDietModalBody.tsx:24–34,64–65,78–79,92–93,125–155`. Null Hb defaults to 10.5 g/dL, missing trimester to 2; the resulting anemia label and patient-specific message are shown/shared as facts. Preserve missingness, require confirmed inputs for individualized advice, and test unknown, invalid and boundary cases.

**P0-03 False reassuring risk and missing clinical history on query failure.** `app/(app)/patients/[id]/report/page.tsx:39,66–88`. Response errors are never checked; failed visits/events become empty and missing risk becomes `on_track`. A DB outage can resemble normal care status. Fail closed with retryable incomplete-report state; do not print a misleading summary.

### P1 — high

- **P1-01 Partial OCR silently appears complete.** `lib/ocr.ts:181–193,223–233`; `lib/sarvamDocs.ts:13,48–68`; `lib/ocrSave.ts:15`. Local scanned PDF fallback reads only page 1; a mixed PDF with ≥20 non-whitespace text characters bypasses OCR for other pages; provider `partially_completed` accepted, document errors ignored. Persist page coverage and review status, and prevent partial extraction being represented as complete.
- **P1-02 Non-atomic document assignment and completion.** `app/(app)/documents/actions.ts:95–117`: two independent updates, neither verifies affected row count. First can succeed while second fails; filtered zero-row update can report success. Use atomic RPC with clinic/patient/event ownership validation and row-count checks. Cross-patient or cross-clinic exploitability remains unverified pending migration review.
- **P1-03 Orphaned sensitive uploads.** `components/DocumentUploader.tsx:102–124`: storage upload precedes DB insert, with no rollback in the displayed failure path. `app/(app)/documents/actions.ts:210–244`: DB deletion precedes storage removal; failed removal leaves orphan bytes. Add compensating cleanup and durable reconciliation with safe access controls.
- **P1-04 Hardcoded ASHA identity.** `app/(app)/patients/[id]/report/page.tsx:179–180`: fixed name and phone included for every patient including live records. Replace with verified clinic/patient contact or unknown. May misdirect follow-up.
- **P1-05 Provider privacy and quota controls require verification.** `app/api/ocr/route.ts:14–27`, `lib/sarvamDocs.ts:40–44`, `app/api/voice-vitals/route.ts:10–23`, `lib/auth.ts:30–39`. Raw clinical file/audio is forwarded to third party; demo sessions are accepted by auth. No route-level consent, rate limit or redaction shown in these files. Deployment-wide safeguards and provider retention terms not verified. Require documented permission, processing agreement, quota enforcement and synthetic-only demo data before real use.
- **P1-06 Clinical nutrition advice is not demonstrably individualized or approved.** `components/NutritionDietModalBody.tsx:44–56,59–103,194–210`. Static advice and numerical absorption claim are shared without visible provenance, medication/disease/allergy adaptation or clinical sign-off in this component. Severe anemia shares the same food message as other categories except label. Validate content with obstetric clinician; include appropriate escalation and distinguish educational from treatment advice. Hardcoded 108 is labeled clinic helpline at 72,100; verify correct contact labeling.
- **P1-07 Report truncation without confirmed continuation.** `components/OnePagePatientReport.tsx:494,589,622` limits visits to 4, scan metrics to 3, care events to 5. Omitted critical entries may not be visible; prove explicit truncation notice and prioritize high-risk items. `app/globals.css:244–245` describes multipage A4 report; one-page requirement not proven. No rendered print test completed.
- **P1-08 Profile lookup errors treated as missing user profile.** `lib/auth.ts:46–51` discards query error, sends user to onboarding on failed lookup. Distinguish legitimate onboarding from retryable failure.

### P2 — medium

- **P2-01 Clipboard success before completion.** `components/NutritionDietModalBody.tsx:243–245` does not await clipboard promise or catch denial, then reports copied. Await and show error/fallback.
- **P2-02 Missing audio index coerced to zero.** `app/api/consultations/upload/route.ts:15–16`: `Number(null)` is 0; missing or blank header accepted. Require explicit valid integer string; test absent/blank/duplicate.
- **P2-03 API error contract inconsistent for auth.** `lib/auth.ts:44,51` redirects, API routes use `unstable_rethrow` (`app/api/ocr/route.ts:29`, `app/api/voice-vitals/route.ts:25`, `app/api/consultations/upload/route.ts:28`). Verify unauthenticated requests return deliberate API responses rather than login HTML; not runtime-confirmed.

## 4. Database/security observations

`supabase/migrations/20260925000359_documents_storage.sql:6–25` defines private storage and clinic-prefix policies for select/insert/delete. `supabase/migrations/20261126000200_harden_security_definer_functions.sql:6–24` relocates elevated onboarding logic to private schema and restricts grants. These are positive static controls, not proof of tenant isolation. Remaining migrations, composite FK ownership, all RLS policies, RPC grants, signed URL expiration, audit logs, retention, offline cache isolation and live schema drift require review. Test with two clinics, doctor/staff/anonymous identities and synthetic records, including direct REST and storage access.

## 5. Static checks and test results

| Check | Command | Result |
|---|---|---|
| Clone | git clone https://github.com/madhavzanwar/Matruseva.git /mnt/data/Matruseva | FAIL, DNS resolution, exit 128; no source line applies |
| Dependency install | npm ci | NOT RUN — no checkout |
| Typecheck | npm run typecheck | NOT RUN — no checkout |
| Lint | npm run lint | NOT RUN — no checkout |
| Build | npm run build | NOT RUN — no checkout |
| Unit tests | npm test | NOT RUN — no checkout |
| E2E | npm run test:e2e | NOT RUN — no checkout |
| SQL validation | npm run db:validate | NOT RUN — no checkout |
| Dependency advisories | npm audit --omit=dev --audit-level=high | NOT RUN — no checkout |

Commands verified at `package.json:5–17`; CI workflow at `.github/workflows/ci.yml:20–43` specifies lint, typecheck, unit tests, SQL validation, audit and build, but no E2E step. GitHub Actions runs query returned an empty workflow_runs array; no CI pass evidence was available. Existing tests were inventoried by filename but not executed. No compiler/linter error or warning counts can be asserted. **P1 verification gap:** lack of executed checks blocks release readiness; not proof that code fails compilation.

## 6. Strict isolated fix sequence (proposed only; no implementation)

0. Obtain actual checkout of pinned commit; read all tracked source/config/styles/migrations/tests; record inventory and hashes; run baseline checks above in isolated synthetic-data environment; update this report. Read AGENTS.md and installed Next docs before any implementation. Request approval before changing source.
1. Fix live report data provenance (P0-01, P1-04). Regression: real records with no scans must never show invented scan/history/contact. Demo explicitly labeled. Run report tests and checks.
2. Fix report query failure state (P0-03). Regression: each DB read failure blocks misleading export; legitimate empty history remains distinguishable.
3. Fix nutrition missing values (P0-02). Regression: null Hb/trimester remains unknown in UI and all three shared languages.
4. Fix nutrition clinical content and clipboard (P1-06, P2-01). Obtain clinician approval and test special dietary needs and denied clipboard.
5. Fix OCR page coverage/status (P1-01). Test digital, mixed, multipage scanned PDFs, prescriptions, Marathi/Hindi handwriting, cloud timeout, oversized files and retry. Require human confirmation of extracted clinical values.
6. Fix document assignment transaction (P1-02). Test rollback, inaccessible IDs, wrong-patient care event, zero affected rows and duplicate requests.
7. Fix upload/delete reconciliation (P1-03). Inject failures and verify no orphaned clinical files or falsely successful UI.
8. Fix authentication error distinction/API contract (P1-08, P2-03). Test expired sessions, service outage, no profile, roles and tenant isolation.
9. Fix OCR/voice provider controls (P1-05) independently per endpoint, beginning with OCR, then vitals and consultation. Verify quotas, consent, safe logging and provider failures. Fix missing part index in consultation upload (P2-02).
10. Fix clinical print layout (P1-07). Use synthetic short/long records, all languages, actual A4 PDFs and browser print tests; assert no clipping or hidden critical data; if content cannot safely fit, explicitly use continuation pages.
11. Address further findings from full audit one feature per step. Validate migrations on disposable DB and complete two-tenant security tests.
12. Final release gate: lint/typecheck/build/unit/SQL/E2E all pass, clinically reviewed OCR/nutrition/report content, no unresolved P0 or P1 clinical/security risks, doctor acceptance on synthetic records before real records.

For every approved fix: isolate changes in a single feature, add focused regression tests, run baseline suite, review diff and stop on failures. Do not combine unrelated refactors.

## 7. Coverage ledger

Full source returned and reviewed: `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `lib/auth.ts`, `lib/demo.ts`, `lib/sarvamDocs.ts`, `lib/ocrSave.ts`, `app/api/ocr/route.ts`, `app/api/voice-vitals/route.ts`, `app/api/consultations/upload/route.ts`, `components/NutritionDietModalBody.tsx`, `app/(app)/patients/[id]/report/page.tsx`, `supabase/migrations/20261126000200_harden_security_definer_functions.sql`.

Selected excerpts reviewed: `lib/obstetricReportData.ts`, `components/OnePagePatientReport.tsx`, `components/DocumentUploader.tsx`, `lib/ocr.ts`, `app/(app)/documents/actions.ts`, `app/(app)/patients/[id]/actions.ts`, `app/globals.css`, `supabase/migrations/20260925000359_documents_storage.sql`. All other files only inventoried, not fully audited, including existing historical audit reports. This report intentionally does not claim exhaustive findings or successful end-to-end checks.

**Approval gate:** no source modifications authorized or performed. Audit coverage remains incomplete due to clone failure. No real patient data should be used based on this report.

## Cumulative remediation review — December 7, 2026

**Release gate: OPEN.** This change set was prepared offline; no package installation, application runtime, database migration execution, browser tests, or production build was performed. Source edits are not clinical sign-off. All rows remain OPEN for verification rather than being falsely certified RESOLVED. The original findings above are retained as historical evidence, not as current line references.

| Finding | Current disposition | Source evidence |
|---|---|---|
| P0-01 | OPEN — source remediation | `lib/obstetricReportData.ts`, `lib/obstetricQuestionnaire.ts`, report route and report component; separate synthetic demo fixtures; null clinical history |
| P0-02 | OPEN — source remediation | `lib/nutritionInput.ts`, `lib/nutritionDraft.ts`, nutrition component/actions, `lib/voiceCounselor.ts` |
| P0-03 | OPEN — source remediation | `lib/clinicalRead.ts`, `lib/snapshot.ts`, detail/report routes, `components/ClinicalUnavailable.tsx` |
| P1-01 | OPEN — source remediation | `lib/ocrPages.ts`, `lib/ocr.ts`, `lib/ocrSave.ts`, `components/OcrPageReview.tsx`, migration 20261207000100; PDF page tracking and review. Unsupported multi-frame image containers explicitly rejected; convert to PDF. |
| P1-02 | OPEN — source remediation | `assign_document_atomic` in 20261207000000, document actions, ownership guards 20261207000300 |
| P1-03 | OPEN — source remediation | `lib/storageRollback.ts`, uploader, cleanup panel/actions, migrations 20261207000000 and 20261207000300; reconcile ambiguous commits and queued removals. Database and object storage are separate systems, not one ACID transaction. |
| P1-04 | OPEN — source remediation | Nullable ASHA columns, `asha-actions.ts`, `AshaContactEditor.tsx`, `lib/ashaContact.ts` |
| P1-05 | OPEN — source remediation | `lib/localAI.ts`, `lib/localOcr.ts`, `lib/localSpeech.ts`, local routes/health, no cloud inference fallback; local-only speech voices; consent and host configuration remain mandatory |
| P1-06 | OPEN — source remediation | `nutrition-actions.ts`, `lib/nutritionDraft.ts`, editable confirmed draft UI, 20261207000200; clinical content and languages require doctor sign-off |
| P1-07 | OPEN — source remediation | Full on-screen dossier, separate compact `ClinicalPrintSummary.tsx`, A4 print rules; arbitrary unbounded text may continue to another page rather than be clipped |
| P1-08 | OPEN — source remediation | `lib/auth.ts` profile error handling; verify auth/profile outage paths |
| P2-01 | OPEN — source remediation | Nutrition share awaits clipboard result; error surfaced; other copy paths require QA |
| P2-02 | OPEN — source remediation | Consultation upload index validation and expected part count |
| P2-03 | OPEN — source remediation | OCR, audio and local health API error responses; verify middleware behavior |
| NEW P0 | OPEN — source remediation | Original profile self-update policy can permit identity/role changes via direct API; migration 20261207000300 guards authenticated privilege columns. Test as real staff and doctor. |
| NEW P1 | OPEN — source remediation | OCR-to-visit notes gate and database review invalidation; default service-worker runtime caching disabled; verify old caches cleared. |
| NEW P1 | OPEN — requires further review | Dating/schedule update was made atomic in 20261207000400; regression testing still required. Off-device contact sharing, offline queue retention, other multi-step writes and every RLS edge case remain to be audited with a real local database. |

### Offline audit scope
Automated text scan examined 296 tracked readable text files (including all original SQL, source, configuration and tests available at that point). This is not equivalent to a full manual file-by-file end-to-end audit. Binary assets and package behavior were not clinically validated. Synthetic fixture data may contain example contacts; live patient fallback paths must not consume them. Existing P0 regression test retained; additional regression tests cover page failure, contact absence, storage compensation, local inference schema and deletion failures. SQL transaction and multi-tenant integration tests must run on a disposable local database. See `LAUNCH_CHECKLIST.md`.

Do not load real patient records, share production credentials, deploy a local inference build to serverless hosting, or claim one-page/clinical accuracy until the launch gates are met.

## Second-pass QA follow-up

See `QA_VERIFICATION.md` for the new findings, actual standalone checks, isolated native OCR and Chromium print evidence, and remaining launch gates. A sixth migration `20261207000500_document_identity_guard.sql` adds storage identity safeguards. All release-level findings remain OPEN pending integrated verification; no clinical approval has been granted.

## Local integration review

The audited commit matched both GitHub main branches. The cumulative patch applied cleanly in an isolated worktree. The original checkout contained an untracked patch and was preserved. The path inventory is in [docs/launch-audit-inventory.md](docs/launch-audit-inventory.md).

| Priority | Finding during local integration | Change |
| --- | --- | --- |
| P0 | An unavailable clinical report must suppress print and reassuring status, and a confirmed missing record has a distinct outcome. | Route-level regression uses the actual print component and controlled query outcomes. Nutrition server-action tests exercise unknown and changed inputs, doctor confirmation, and staff denial. |
| P1 | Uploaded document associations and review marks could become stale or misleading. | A follow-up migration protects the linked patient, maintains review consistency, and sets the private bucket MIME allow-list. Transactional SQL exercises two clinics, doctor and staff review, and rollback. |
| P1 | Existing configured credentials could leave external sharing active. | Public patient links and the webhook are off by default. The signed webhook body is bounded. The in-app simulator is restricted to demo records. |
| P1 | Disabling new runtime caching could leave prior route and file caches on a shared device. | The replacement service worker removes known retired runtime caches on activation. Deployed-browser and offline retention checks are still required. |
| P1 | Initial registry audit reported production and development advisories. A first audit repair produced an inconsistent optional dependency lock. | Reconciled the lock in a clean scratch directory, then ran a real Node 22 clean install. The final full and production audits each reported zero advisories. |
| P2 | Handoff integration left invalid document retry props, an OPD grouping type error, and lint failures. | Corrected the signed URL and row type usage and fixed lint findings. The test runner now includes existing API route regressions. |
| P2 | Long charts need a printable continuation. | Added explicit compact summary and full dossier actions. Removed automatic treatment statements from the dossier and use recorded care-event status labels. |

Browser, actual Supabase, clinical approval, and release sign-off remain independent gates. See [QA verification](QA_VERIFICATION.md) for executed commands and [security review](SECURITY_REVIEW.md) for open issues.
