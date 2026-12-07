# Matru Seva release readiness

**NO-GO for real patient data or clinical use.** The test target is the isolated launch worktree with synthetic records.

## Release gates

- [x] Verify both remote main branches at audited baseline 86588a8c9c88acfafbeefb70585aac1531760699. Preserve the original local checkout.
- [x] Verify and apply the cumulative 96-file patch. Review QA evidence separately from the launch instructions.
- [x] Record results for the clean dependency install, lint, typecheck, 535 unit tests, SQL parser, dependency audits, and production build.
- [ ] Run migration, tenant isolation, Auth/REST/RPC, private Storage, retry, SQL regression, and backup/restore testing on disposable Supabase.
- [ ] Complete local Ollama and browser Tesseract verification. Validate configured model availability, the supported languages, and the manual speech fallback.
- [ ] Complete the production-browser suite and inspect synthetic A4 evidence. Verify a wide dossier is printable across page breaks.
- [ ] Complete the open privacy and reliability checks in SECURITY_REVIEW.md. Keep patient sharing and the webhook disabled.
- [ ] Obtain obstetric clinician approval of outputs and protocols, clinic acceptance, and privacy/release owner sign-off before real-patient use.
- [ ] Publish locally verified batches through the requested two-repository workflow. Record the primary main SHAs and Bhadra PR URLs here.

See [QA verification](QA_VERIFICATION.md) for command evidence, [audit findings](AUDIT_REPORT.md), [database procedures](DATABASE_MIGRATION_GUIDE.md), and [doctor testing](DOCTOR_TESTING_GUIDE.md).

## Delivery constraints

The primary remote is madhavzanwar/Matruseva. The collaborator remote is VeerbhadraMahant/Matruseva. Both remotes were inspected before integration. Use fast-forward-only publication to the primary main. Cherry-pick each verified batch onto a branch based on the collaborator's current main and verify its PR diff independently. Preserve collaborator branches and leave PRs for their maintainers. Verify deployment configuration before any main push. GitHub reported the CI workflow and zero deployment records, but the repository links to a Vercel site and tracks a Vercel configuration file. The Vercel API returned HTTP 403 for repository and team configuration, so the production linkage remains unverified. Release-owner access is needed to verify the production branch and establish a safe publishing path.

## Resume in this checkout

Branch: qa/launch-readiness-20261207. The source patch was applied directly to the audited commit after the forward and reverse applicability checks. Preserve local commits and any follow-up changes. The sibling qa-evidence directory contains command logs, installed QA tools, and a staged copy of the disposable Supabase project. Treat its runtime logs as local-only because local service startup can print development credentials. Use the saved release state and actual command evidence before marking a gate complete.
