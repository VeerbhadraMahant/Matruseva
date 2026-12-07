# Security and privacy review

## Implemented and reviewed in this checkout

| Priority | Surface | Control and evidence |
| --- | --- | --- |
| P0 | Clinical chart, export, nutrition | Live report paths use measured or explicitly unknown values. Query failures block reports and export. Nutrition is saved only with a doctor session, current clinical inputs, and confirmation. See report and nutrition action regression tests. |
| P0 | Clinic and patient access | The document integrity migration protects existing patient associations and invalidates approval when its reviewer is removed. The local SQL role suite passed. Actual Auth and Storage sessions verified clinic separation and blocked anonymous access. |
| P1 | Outbound links and webhook | The webhook returns 404 unless ENABLE_WHATSAPP_WEBHOOK is set to 1, independently of existing credentials. Signed payload bytes are bounded before parsing. NEXT_PUBLIC_ENABLE_PATIENT_SHARING defaults to 0 and gates WhatsApp links and public patient pages. The simulator writes only to the synthetic demo store. |
| P1 | Uploads and inference | The upload UI and inference API validate the accepted document and image signatures. The private bucket allow-list limits recognized content types. Local inference permits loopback HTTP and forbids network redirects. Page coverage and doctor confirmation remain explicit. |
| P1 | Shared-device caching | New service workers avoid caching runtime responses. Activation removes older named runtime caches that could contain routes, images, or data. Offline write queues remain a local PHI retention concern. |
| P1 | Supply chain | Review the final npm audit evidence for the lockfile that actually installs. Use Node 22 as in CI. |

## Open verification and approval

- Extend the local RLS and Storage evidence to roles without clinic membership, session revocation, and concurrent requests exercising the same object. Signed URL expiry, same-clinic access and cross-clinic denial passed.
- Confirm clinic and reverse-proxy authorization, rate limits, TLS, request time limits, and limits for binary image complexity, PDF page count, audio duration and inference concurrency. File signatures identify format and are only one layer of validation.
- Keep the webhook and public patient sharing disabled pending consent, identity verification, retention decisions, webhook replay controls and clinic-to-sender routing. Existing link recipients, metadata retention and partner processing require privacy review.
- Test the retired cache cleanup and offline queue with shared browser profiles, slow networks, account switching and sign-out. Determine whether clinic policy permits persistent offline PHI and how unsynced data is treated at sign-out.
- Review document and reviewed-plan retention or deletion, operational log access, provider isolation, key rotation and incident recovery with the clinic release owner. Require privacy and clinician sign-off.
