# Security and privacy review

## Implemented and reviewed in this checkout

| Priority | Surface | Control and evidence |
| --- | --- | --- |
| P0 | Clinical chart, export, nutrition | Live report paths use measured or explicitly unknown values. Query failures block reports and export. Nutrition is saved only with a doctor session, current clinical inputs, and confirmation. See report and nutrition action regression tests. |
| P0 | Clinic and patient access | Document integrity guards protect patient associations and invalidate approval when its reviewer is removed. Postnatal links cannot be reassigned, and a vaccine must belong to the specified newborn, patient and clinic. Both local SQL fixtures passed. Actual Auth and Storage sessions verified clinic separation and blocked anonymous access. |
| P1 | Outbound links and webhook | The webhook returns 404 unless ENABLE_WHATSAPP_WEBHOOK is set to 1, independently of existing credentials. Signed payload bytes are bounded before parsing. NEXT_PUBLIC_ENABLE_PATIENT_SHARING defaults to 0 and gates WhatsApp links and public patient pages. The simulator writes only to the synthetic demo store. |
| P1 | Uploads and inference | The upload UI and inference API validate the accepted document and image signatures. The private bucket allow-list limits recognized content types. Local inference permits loopback HTTP and forbids network redirects. Page coverage and doctor confirmation remain explicit. |
| P1 | Shared-device caching | Browser tests verified cleanup of retired caches, no caching of patient-page responses, and sign-out confirmation for queued writes. Switching accounts hides and removes the other account's failed drafts. Offline writes still require a device retention policy. |
| P1 | Consultation recording | Full consultation recording is off by default and restricted to synthetic demo sessions with loopback speech and summary services. The chart, direct page, server actions and audio upload enforce the restriction, including when a clinic session is present in a demo-capable environment. The shared preview always uses manual notes. The synthetic workflow requires consent and binds jobs to the initiating user and clinic. Jobs expire after six hours and discard late transcription results. The optional summary checks for supported writing systems, known identifiers and labeled partial phone numbers. |
| P1 | Supply chain | Review the final npm audit evidence for the lockfile that actually installs. Use Node 22 as in CI. |

## Open verification and approval

- Verify concurrency on the same live object and the deployed access-token and signed-link lifetimes. The disposable Auth/Storage follow-up covered accounts without clinic membership and immediate denial of fresh patient reads and signed URL generation after removing membership. Issued access credentials and already-signed URLs have their own expiry policies. [Supabase sign-out documentation](https://supabase.com/docs/guides/auth/signout)
- Confirm clinic and reverse-proxy authorization, rate limits, TLS, request time limits, and limits for binary image complexity, PDF page count, audio duration and inference concurrency. File signatures identify format and are only one layer of validation.
- Keep the webhook and public patient sharing disabled pending consent, identity verification, retention decisions, webhook replay controls and clinic-to-sender routing. Existing link recipients, metadata retention and partner processing require privacy review.
- Confirm the offline retention policy on representative clinic devices and under slow-network conditions. Determine how clinic staff will handle unsynced data on sign-out.
- Review document and reviewed-plan retention or deletion, operational log access, provider isolation, key rotation and incident recovery with the clinic release owner. Require privacy and clinician sign-off.
