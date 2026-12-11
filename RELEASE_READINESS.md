# Matru Seva release readiness

**Clinic acceptance handoff.** The owner confirmed clinical approval and will run clinic acceptance and handle deployment. The protected testing preview uses fictional records. Use the clinic's approved environment and policies before introducing real patient data.

## Release gates

- [x] Verify both remote main branches at audited baseline 86588a8c9c88acfafbeefb70585aac1531760699. Preserve the original local checkout.
- [x] Verify and apply the cumulative 96-file patch. Review QA evidence separately from the launch instructions.
- [x] Record results for the clean Node 22 dependency install, lint, type checking, unit tests, SQL parser, dependency audits, and webpack production build.
- [x] Apply all 24 migrations and run role, document and postnatal link regressions on disposable Supabase. Exercise Auth, REST/RPC, private Storage, and signed URL expiry. The earlier 22-migration candidate also passed full database restore and synthetic object recovery.
- [x] Verify local GLM-OCR, English/Hindi/Marathi browser OCR, and mixed-PDF page coverage. The synthetic Llama 3.1 strict JSON test passed.
- [x] Exercise the production-browser demo suite and the separate local Supabase signup-to-follow-up workflow. Inspect the synthetic A4 summary and multipage dossier.
- [x] Verify short vitals dictation with local Whisper base. The Hindi–English consultation changed the scripted phone number. Full recording is restricted to an isolated synthetic demo. Use manual notes for clinic acceptance.
- [x] Record the owner's confirmation of clinical approval.
- [ ] Clinic owner completes device and assistive-technology acceptance, physical print checks, representative handwriting checks, and the clinic workflow trial.
- [ ] Release owner verifies production hosting and privacy controls in [SECURITY_REVIEW.md](SECURITY_REVIEW.md), then deploys. Keep external patient sharing and the webhook disabled.

See the [synthetic market-testing guide](docs/market-testing.md), [QA verification](QA_VERIFICATION.md), [follow-up source audit](docs/qa-closure-audit.md), [audit findings](AUDIT_REPORT.md), [database procedures](DATABASE_MIGRATION_GUIDE.md), and [doctor testing](DOCTOR_TESTING_GUIDE.md).

## Delivery constraints

The primary remote is madhavzanwar/Matruseva. The collaborator remote is VeerbhadraMahant/Matruseva. The primary handoff advances `main` from `86588a8c9c88acfafbeefb70585aac1531760699` by fast-forward. The owner repository disables Vercel deployments triggered by Git pushes to `main` and review branches. The owner controls deployment and verifies the actual hosting settings.

The collaborator batches are available as draft [toolchain PR #14](https://github.com/VeerbhadraMahant/Matruseva/pull/14) and [application PR #15](https://github.com/VeerbhadraMahant/Matruseva/pull/15). The collaborator maintains its own `main`.

## Resume in this checkout

The launch worktree's sibling `qa-evidence` directory holds command logs, browser output and the disposable Supabase project. Keep runtime logs local because service startup can print development credentials. The original full-candidate independent pipeline did not produce a verdict. The separate review of the handoff patch found recording isolation, retry, and test-coverage issues that were addressed before handoff. See the [follow-up source audit](docs/qa-closure-audit.md) for details.
