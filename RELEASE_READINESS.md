# Matru Seva release readiness

**NO-GO for real patient data or clinical use.** The test target is the isolated launch worktree with synthetic records.

## Release gates

- [x] Verify both remote main branches at audited baseline 86588a8c9c88acfafbeefb70585aac1531760699. Preserve the original local checkout.
- [x] Verify and apply the cumulative 96-file patch. Review QA evidence separately from the launch instructions.
- [x] Record results for the clean Node 22 dependency install, lint, type checking, unit tests, SQL parser, dependency audits, and webpack production build.
- [x] Apply all 24 migrations and run role, document and postnatal link regressions on disposable Supabase. Exercise Auth, REST/RPC, private Storage, and signed URL expiry. The earlier 22-migration candidate also passed full database restore and synthetic object recovery.
- [x] Verify local GLM-OCR, English/Hindi/Marathi browser OCR, and mixed-PDF page coverage. The synthetic Llama 3.1 strict JSON test passed.
- [x] Exercise the production-browser demo suite and the separate local Supabase signup-to-follow-up workflow. Inspect the synthetic A4 summary and multipage dossier.
- [ ] Qualify the release-configured LLM and multilingual consultation workflow. Short vitals dictation passed the synthetic acceptance test with local Whisper base. The Hindi–English consultation still changed readings or identifiers across model trials. Use manual entry for supervised acceptance.
- [ ] Complete manual assistive-technology, physical printer, clinical handwriting, shared-device/offline, and deployment verification.
- [ ] Complete the open privacy and reliability checks in SECURITY_REVIEW.md. Keep patient sharing and the webhook disabled.
- [ ] Obtain obstetric clinician approval of outputs and protocols, clinic acceptance, and privacy/release owner sign-off before real-patient use.
- [ ] Publish locally verified batches through the requested two-repository workflow. Record the primary main SHAs and Bhadra PR URLs here.

See the [synthetic market-testing guide](docs/market-testing.md), [QA verification](QA_VERIFICATION.md), [follow-up source audit](docs/qa-closure-audit.md), [audit findings](AUDIT_REPORT.md), [database procedures](DATABASE_MIGRATION_GUIDE.md), and [doctor testing](DOCTOR_TESTING_GUIDE.md).

## Delivery constraints

The primary remote is madhavzanwar/Matruseva. The collaborator remote is VeerbhadraMahant/Matruseva. Both remotes were inspected before integration. Use fast-forward-only publication to the primary main. Cherry-pick each verified batch onto a branch based on the collaborator's current main and verify its PR diff independently. Preserve collaborator branches and leave PRs for their maintainers. Verify deployment configuration before any main push. GitHub reported the CI workflow and zero deployment records, but the repository links to a Vercel site and tracks a Vercel configuration file. The Vercel API returned HTTP 403 for repository and team configuration, so the production linkage remains unverified. Release-owner access is needed to verify the production branch and establish a safe publishing path.

## Resume in this checkout

The source patch and initial verification are on `qa/launch-readiness-20261207`. Subsequent fixes are on `qa/launch-verification-fixes-20261207`. The five-item follow-up is on `qa/launch-audit-closure-20261207`. The launch worktree's sibling `qa-evidence` directory holds command logs, browser output and the disposable Supabase project. Keep runtime logs local because service startup can print development credentials. The first independent no-mistakes run failed during review after an invalid reviewer response and a daemon crash. The rerun on the parent candidate has no verdict. QA verification records the direct checks separately.
