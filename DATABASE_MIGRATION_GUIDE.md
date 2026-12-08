# Database migration and backup verification

## Disposable environment

Run the official Supabase CLI using a separate Docker project ID and verified unused ports. The local test stack used project ID `matruseva_launch_qa_20261207`, API port 55321, PostgreSQL port 55322, and a Docker bridge configured to bind ports to loopback. The staging directory is a copy of `supabase/` in the QA evidence directory. Disable seeding if no synthetic seed file is provided. Confirm the project ID and connection target before migration operations. Never link this project to a hosted medical database.

1. Apply migrations in filename order with `supabase start` for an empty local stack. Use `supabase migration up --local` for newly added migrations on that stack. Compare the migration ledger with the tracked files.
2. Run `npm run db:validate` for parser validation. Execute `supabase/tests/document_integrity.sql` with `psql -X -v ON_ERROR_STOP=1 -f` against the verified local project, or use the project's PostgreSQL container client. This is a transactional psql script.
3. Generate public types with `supabase gen types typescript --local --schema public`. Compare with `lib/supabase/types.ts` and exercise the app with the same database.
4. Verify the private bucket via the local Storage API. Check signed URL expiration, recovery after upload or delete failures, and that cleanup preserves referenced files.

The disposable PostgreSQL 17.12 runtime applied all 22 migrations and passed the SQL assertions. Local public type generation exited successfully. Actual doctor, staff, external-clinic, and anonymous sessions exercised the private Storage policies. A signed URL returned the exact synthetic object bytes before expiration and was rejected after expiration.

## Pending changes for a shared target

No shared schema changes are authorized by this guide. The six recovered migrations add document and contact integrity, OCR review, nutrition, access guards, atomic dating updates, and immutable storage identity. The follow-up `20261207000600_document_patient_integrity.sql` protects associations with existing patients, clears approval when a reviewer is removed, and restricts new document uploads to PDFs, PNGs and JPEGs. Detect duplicate storage paths and historical invalid relationships before scheduling a migration. Do not silently rewrite prior migrations or existing records.

## Synthetic backup and restore drill

Create an independent disposable restore database or stack. Record source and target project identifiers and the exact loopback hosts and ports. Create a synthetic patient, visit, reviewed OCR/document metadata and a private object. Use the local version of `pg_dump` and `pg_restore` for the database archive, and export Storage objects through the local API. Store archives outside Git. Restore into the disposable destination, then compare the synthetic records, Auth access, bucket permissions, object checksums and signed URL behavior. A PostgreSQL dump of Storage metadata does not include the object bytes. Record database and object recovery outcomes and the cleanup result before using this procedure on an approved clinic deployment.

The disposable drill used `pg_dump --format=custom`, created an empty target using `createdb -T template0`, and ran `pg_restore --exit-on-error --no-owner --no-acl` as the disposable container's PostgreSQL administrator. The restored migration ledger, synthetic clinic and private bucket record matched. A separate Storage recovery copied the exported synthetic bytes to a private recovery clinic path and verified an exact SHA-256 match and tenant isolation. Validate the approved target's role ownership, grants and recovery workflow before using it.
