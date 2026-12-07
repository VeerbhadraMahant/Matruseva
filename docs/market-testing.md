# Matru Seva synthetic market testing

The password-protected testing preview runs a dedicated synthetic demo. The invitation contains the URL and access credentials. Tester edits are visible to other invitees in that preview. Use fictional names, contact numbers and files. Use the separate production release checklist for a clinic rollout.

## Test session

1. Open the preview on a phone and on a desktop. Check that the synthetic-testing banner is visible and choose **Demo sign in**.
2. Review a seeded patient, register a fictional one, and record a visit manually. Check that the visit and upcoming care items appear after returning to the worklist.
3. Review the nutrition dialog, a seeded document and the print preview. Use a generated test image if you try uploading. Leave calls and messaging in the app.
4. Record the device, browser, page, expected result and observed result for problems. Screenshots should contain only the demo data.

Short vitals dictation passed on the local test setup. The shared preview uses manual entry while mixed-language consultation is being qualified. The transient preview uses no Supabase configuration or production integrations.

## Delivery

- [Madhav's application review](https://github.com/madhavzanwar/Matruseva/pull/5)
- [Bhadra's toolchain batch](https://github.com/VeerbhadraMahant/Matruseva/pull/14)
- [Bhadra's cumulative application batch](https://github.com/VeerbhadraMahant/Matruseva/pull/15)

Bhadra's application batch includes the toolchain. Review the toolchain first. The review branches have Vercel deployments disabled. Verify the production deployment branch and settings before advancing either production-connected main. See [release readiness](../RELEASE_READINESS.md) for the remaining clinical gates.
