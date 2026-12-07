# Launch audit file inventory

This snapshot records automated byte inventory for the audited baseline, the local handoff, and live QA changes.
Coverage in this table is an inventory. See the audit report and QA evidence for traced behavior and remaining manual review.
The digest column shows the first 12 characters of SHA-256. Files ignored by Git are outside this inventory.

## .github

| Path | Scope | Snapshot |
| --- | --- | --- |
| `.github/workflows/ci.yml` | baseline | 1396 bytes, 0d850bcb2fc7 |

## app

| Path | Scope | Snapshot |
| --- | --- | --- |
| `app/(app)/AppI18nProvider.tsx` | baseline | 199 bytes, 15b818120d2a |
| `app/(app)/calls/actions.ts` | live QA | 10612 bytes, e336f46a8660 |
| `app/(app)/calls/page.tsx` | live QA | 6591 bytes, d1c999b4c9c6 |
| `app/(app)/documents/actions.ts` | handoff | 10739 bytes, 845abaca5450 |
| `app/(app)/documents/page.tsx` | handoff | 9107 bytes, 3cfeaf44825f |
| `app/(app)/error.tsx` | handoff | 339 bytes, 4b5f8ddebc51 |
| `app/(app)/layout.tsx` | handoff | 1678 bytes, 98f6431eb82c |
| `app/(app)/loading.tsx` | baseline | 1513 bytes, 24a936e207d9 |
| `app/(app)/opd/page.tsx` | handoff, live QA | 6201 bytes, 9b38c6abcf88 |
| `app/(app)/patients/[id]/actions.ts` | handoff, live QA | 19718 bytes, 7e75e249aa2e |
| `app/(app)/patients/[id]/asha-actions.ts` | handoff | 1105 bytes, 36411f6101f3 |
| `app/(app)/patients/[id]/consult/actions.ts` | handoff | 4087 bytes, e86af5daca5a |
| `app/(app)/patients/[id]/consult/page.tsx` | baseline | 1322 bytes, 3018a64bc427 |
| `app/(app)/patients/[id]/listen/page.tsx` | handoff | 3520 bytes, 640bcfaf6699 |
| `app/(app)/patients/[id]/loading.tsx` | baseline | 2076 bytes, e09873ba8fa3 |
| `app/(app)/patients/[id]/nutrition-actions.test.ts` | live QA | 2750 bytes, 44e8a1813bd2 |
| `app/(app)/patients/[id]/nutrition-actions.ts` | handoff, live QA | 4986 bytes, a0cb2b53cf35 |
| `app/(app)/patients/[id]/page.tsx` | handoff, live QA | 34354 bytes, 33b4d47e7248 |
| `app/(app)/patients/[id]/postnatal-actions.ts` | baseline | 9369 bytes, 27d46cc148da |
| `app/(app)/patients/[id]/postnatal-summary/page.tsx` | handoff | 12391 bytes, 583bd4ae2048 |
| `app/(app)/patients/[id]/report/page.test.ts` | live QA | 3104 bytes, 48ce694c490f |
| `app/(app)/patients/[id]/report/page.tsx` | handoff, live QA | 6885 bytes, 4400503fb9d3 |
| `app/(app)/patients/actions.ts` | baseline | 10794 bytes, 91e07442c22f |
| `app/(app)/patients/new/loading.tsx` | baseline | 773 bytes, 124ebaacc099 |
| `app/(app)/patients/new/page.tsx` | baseline | 7584 bytes, 84dd18717833 |
| `app/(app)/patients/page.tsx` | baseline | 2348 bytes, 28dcb17898f6 |
| `app/(app)/scan/page.tsx` | baseline | 2245 bytes, a2850ad0aeec |
| `app/(app)/settings/actions.ts` | baseline | 13998 bytes, f5826235fa78 |
| `app/(app)/settings/loading.tsx` | baseline | 1157 bytes, 28555240e2ca |
| `app/(app)/settings/page.tsx` | baseline | 10314 bytes, 707e3a45fcfc |
| `app/(app)/today/loading.tsx` | baseline | 2632 bytes, d84ef2b0fcfe |
| `app/(app)/today/page.tsx` | baseline | 6080 bytes, aa08ffa881a1 |
| `app/(app)/today/view-model.ts` | baseline | 7070 bytes, 5f58352e7382 |
| `app/(auth)/actions.ts` | baseline | 6405 bytes, 9644e0f4fbb0 |
| `app/(auth)/forgot-password/page.tsx` | baseline | 300 bytes, d49200fe55eb |
| `app/(auth)/login/login-form.tsx` | baseline | 4561 bytes, 31dd67a4d088 |
| `app/(auth)/login/page.tsx` | baseline | 231 bytes, 7b0a8d6f1394 |
| `app/(auth)/onboarding/page.tsx` | baseline | 2256 bytes, 40a7584384b4 |
| `app/(auth)/reset-password/page.tsx` | baseline | 866 bytes, 6ba07daa295e |
| `app/(auth)/signup/page.tsx` | baseline | 235 bytes, 6d09aac13d94 |
| `app/(auth)/signup/signup-form.tsx` | baseline | 4356 bytes, d23ae5f0b55f |
| `app/api/consultations/upload/route.ts` | handoff, live QA | 2021 bytes, 4a626c9495aa |
| `app/api/local-health/route.ts` | handoff | 388 bytes, 86481a2bc692 |
| `app/api/ocr/route.ts` | handoff, live QA | 1397 bytes, 532c1ecf088b |
| `app/api/voice-vitals/route.ts` | handoff | 1876 bytes, a00f68478d1e |
| `app/api/whatsapp/webhook/route.test.ts` | live QA | 3333 bytes, d7145c2da938 |
| `app/api/whatsapp/webhook/route.ts` | live QA | 4960 bytes, 9fe95fcfcf62 |
| `app/auth/callback/route.ts` | baseline | 1803 bytes, b1454230632a |
| `app/auth/staff-invite/actions.ts` | baseline | 1608 bytes, 796791644b32 |
| `app/auth/staff-invite/page.tsx` | baseline | 1532 bytes, 6c7931ad2dfe |
| `app/favicon.ico` | baseline | 25931 bytes, 2b8ad2d33455 |
| `app/globals.css` | handoff, live QA | 13772 bytes, 3568bf805b21 |
| `app/layout.tsx` | handoff | 1234 bytes, 5b93ce1b6446 |
| `app/listen/[token]/page.tsx` | handoff, live QA | 3366 bytes, f72ad22b83cf |
| `app/manifest.ts` | baseline | 668 bytes, d493c662b189 |
| `app/offline/page.tsx` | baseline | 990 bytes, 430785620854 |
| `app/page.tsx` | baseline | 13395 bytes, 50f281a6333b |
| `app/sw.ts` | handoff, live QA | 1397 bytes, 16b9c84eaf30 |

## components

| Path | Scope | Snapshot |
| --- | --- | --- |
| `components/AppNav.tsx` | baseline | 17332 bytes, 736cf90816a6 |
| `components/AppShell.tsx` | baseline | 2261 bytes, fdf21c04c3f7 |
| `components/AshaContactEditor.tsx` | handoff | 1185 bytes, 662267200ba8 |
| `components/AssignDocumentForm.tsx` | handoff | 5726 bytes, 625a42278bb4 |
| `components/CallQueue.tsx` | baseline | 35217 bytes, 2fbaac22981b |
| `components/CallQueueBadge.tsx` | baseline | 1687 bytes, 24a398f101f9 |
| `components/ClinicAnalyticsSummary.tsx` | baseline | 8208 bytes, fb4f36908028 |
| `components/ClinicalPrintSummary.tsx` | handoff | 3947 bytes, 07c631c1e882 |
| `components/ClinicalUnavailable.tsx` | handoff | 320 bytes, bf3b011fef16 |
| `components/ClosePregnancyForm.tsx` | baseline | 1522 bytes, 5143ce38f6a8 |
| `components/ClosePregnancyModal.tsx` | baseline | 18857 bytes, 6c610653c270 |
| `components/CommandPalette.tsx` | baseline | 7289 bytes, 713bc220184a |
| `components/ConsultationRecorder.tsx` | handoff | 16921 bytes, d9208d50c771 |
| `components/ContactLogForm.tsx` | baseline | 2685 bytes, 9174aa7cdb58 |
| `components/DeleteDocumentButton.tsx` | baseline | 3276 bytes, 1f9fe65bcf90 |
| `components/DocumentCleanupPanel.tsx` | handoff | 1068 bytes, 7d1593759630 |
| `components/DocumentPreview.tsx` | baseline | 1538 bytes, e2b9037b43d9 |
| `components/DocumentUploader.tsx` | handoff, live QA | 12461 bytes, 5502c558468e |
| `components/EditPatientModal.tsx` | baseline | 1806 bytes, 9ff505d42c6d |
| `components/EditPatientModalBody.tsx` | baseline | 16282 bytes, 5ac0c251bd9b |
| `components/ExtractedValues.tsx` | baseline | 1819 bytes, a2c13546d4c6 |
| `components/LanguageSwitcher.tsx` | baseline | 6515 bytes, 72905e9bd8c6 |
| `components/LocalAiStatus.tsx` | handoff, live QA | 1357 bytes, 3f35af8388b5 |
| `components/MarkDoneButton.tsx` | baseline | 3541 bytes, 8b8ab2a0866b |
| `components/MotherAudioPlayer.tsx` | handoff | 17279 bytes, 54a34001a458 |
| `components/MotherHealthCard.tsx` | baseline | 1625 bytes, 781d5a86a8a3 |
| `components/MotherHealthCardBody.tsx` | baseline | 11047 bytes, f9bf0906f854 |
| `components/NutritionDietModal.tsx` | handoff | 1486 bytes, 48fa4060001b |
| `components/NutritionDietModalBody.tsx` | handoff, live QA | 6110 bytes, 6bdacf5d59a7 |
| `components/ObstetricQuestionnaireFields.tsx` | handoff | 24102 bytes, 6d29267b70b1 |
| `components/OcrPageReview.tsx` | handoff | 2642 bytes, 60d25db865c3 |
| `components/OcrRetryButton.tsx` | baseline | 1367 bytes, dbded8796d4c |
| `components/OfflineSync.tsx` | baseline | 8899 bytes, e3b607aa29e4 |
| `components/OnePagePatientReport.tsx` | handoff, live QA | 36567 bytes, 89192d48ee1e |
| `components/PatientDetailDialog.tsx` | baseline | 1053 bytes, d5512311b347 |
| `components/PatientDetailInteractive.tsx` | baseline | 4332 bytes, 03c71c41135b |
| `components/PatientTable.tsx` | baseline | 13955 bytes, ba55e4a0fa6e |
| `components/PdfThumbnail.tsx` | baseline | 1261 bytes, a078ea0362de |
| `components/PregnancyTimeline.tsx` | baseline | 5177 bytes, d72f0cda362d |
| `components/QRScannerModal.tsx` | baseline | 10755 bytes, e5e476f8ea35 |
| `components/SplitScreenVisitWorkspace.tsx` | handoff | 22570 bytes, 23890b55a165 |
| `components/SubmitButton.tsx` | baseline | 809 bytes, 5adbab92cd13 |
| `components/Toaster.tsx` | baseline | 2825 bytes, 63be5c0d2ab5 |
| `components/VisitForm.tsx` | baseline | 11273 bytes, 35d3d413d929 |
| `components/VitalsTrendCharts.tsx` | baseline | 1163 bytes, 244ddb2053ad |
| `components/VitalsTrendChartsImpl.tsx` | baseline | 34283 bytes, 53679764436e |
| `components/VoiceCounselorModal.tsx` | baseline | 1942 bytes, deb7e0f30669 |
| `components/VoiceCounselorModalBody.tsx` | handoff, live QA | 20505 bytes, de40377dae9c |
| `components/VoiceScribeModal.tsx` | baseline | 671 bytes, fd3f535fac62 |
| `components/VoiceScribeModalContent.tsx` | handoff | 22864 bytes, f6b3719a8da3 |
| `components/WhatsAppBotSimulator.tsx` | baseline | 19170 bytes, 0963bbf0e28e |
| `components/auth/AuthShell.tsx` | baseline | 4419 bytes, b374aefb3064 |
| `components/auth/GoogleSignInButton.tsx` | baseline | 1637 bytes, 6376d2daf760 |
| `components/auth/PasswordResetForm.tsx` | baseline | 2752 bytes, a4f471ec1c7b |
| `components/charts/TrendChart.tsx` | baseline | 13206 bytes, 22bd42b99b7a |
| `components/marketing/Backdrops.tsx` | baseline | 2972 bytes, 1d4a019b7f57 |
| `components/marketing/Reveal.tsx` | baseline | 1116 bytes, 1581ee3ce3b2 |
| `components/offlineActions.ts` | baseline | 2110 bytes, ee59ba745adb |
| `components/postnatal/BabyCard.tsx` | baseline | 8678 bytes, 9737017674c2 |
| `components/postnatal/PostnatalDueCard.tsx` | baseline | 3933 bytes, ad3665c104bc |
| `components/postnatal/PostnatalPanel.tsx` | baseline | 5212 bytes, d04a3fe0603f |
| `components/postnatal/PostnatalSummaryPrintButton.tsx` | baseline | 598 bytes, 6533b96f544e |
| `components/postnatal/RecordVisitModal.tsx` | baseline | 11302 bytes, 04874d96b812 |
| `components/postnatal/VisitSchedule.tsx` | baseline | 3467 bytes, 247879edf16c |
| `components/postnatal/shared.tsx` | baseline | 2990 bytes, 0f329e13aacb |
| `components/settings/ClinicDetailsForm.tsx` | baseline | 1945 bytes, d43c37ecd6d1 |
| `components/settings/ClinicalProtocolSignOff.tsx` | baseline | 7409 bytes, 072c38f87443 |
| `components/settings/DoctorProfessionalDetailsForm.tsx` | baseline | 2690 bytes, e2c361db2549 |
| `components/settings/MessageTemplatesForm.tsx` | baseline | 9317 bytes, d10ef309de4a |
| `components/settings/RemoveStaffButton.tsx` | baseline | 850 bytes, 5312771582a4 |
| `components/settings/RiskThresholdsForm.tsx` | baseline | 2008 bytes, 1cd9758fcace |
| `components/settings/ScheduleItemRow.tsx` | baseline | 2649 bytes, d69f091ccf28 |
| `components/settings/StaffInviteForm.tsx` | baseline | 1650 bytes, 0a958e96a907 |
| `components/today/HeroCard.tsx` | baseline | 3048 bytes, bdbaeebd340c |
| `components/today/QuickActions.tsx` | baseline | 1845 bytes, a878e80a46c3 |
| `components/today/StatusBadge.tsx` | baseline | 1591 bytes, bffeddb23fe1 |
| `components/today/TodayWorklist.tsx` | baseline | 13586 bytes, abb54524ca9d |
| `components/today/UpcomingDeliveries.tsx` | baseline | 2443 bytes, e913bdbab318 |
| `components/today/types.ts` | baseline | 1236 bytes, 3434d1cf9162 |
| `components/ui.tsx` | baseline | 6389 bytes, cd5e2e6261fe |

## design-system

| Path | Scope | Snapshot |
| --- | --- | --- |
| `design-system/tailwind.theme.css` | baseline | 2724 bytes, 34e5692edca0 |
| `design-system/tokens.css` | baseline | 2232 bytes, b796081903df |

## docs

| Path | Scope | Snapshot |
| --- | --- | --- |
| `docs/ANALYSIS_REPORT.md` | baseline | 33693 bytes, 816e26a1b690 |
| `docs/I18N.md` | baseline | 6053 bytes, 8e8c05b90a28 |
| `docs/POSTNATAL.md` | baseline | 9297 bytes, bc9da2059fde |
| `docs/PROJECT_AUDIT_2026_11_27.md` | baseline | 21842 bytes, a69e9f08ddc1 |
| `docs/SECURITY.md` | baseline | 4620 bytes, 409e0ebb63f4 |

## e2e

| Path | Scope | Snapshot |
| --- | --- | --- |
| `e2e/README.md` | handoff | 2154 bytes, 982f22b6027b |
| `e2e/api-guards.spec.ts` | handoff | 2336 bytes, 312ebfd205d5 |
| `e2e/audit-auth.spec.ts` | baseline | 1722 bytes, 3847d3812b8b |
| `e2e/audit-clinic.spec.ts` | baseline | 13700 bytes, f0c45f5772f4 |
| `e2e/audit-patient.spec.ts` | handoff | 12946 bytes, 15a06e4efadf |
| `e2e/audit-worklist.spec.ts` | baseline | 10808 bytes, 856277e061e5 |
| `e2e/call-queue-controls.spec.ts` | live QA | 4624 bytes, 4099d048cec6 |
| `e2e/consultation-scribe.spec.ts` | handoff | 3013 bytes, ca1fdd9c112e |
| `e2e/documents.spec.ts` | handoff | 4418 bytes, f3a57e0abeb5 |
| `e2e/fixtures/consultation.wav` | baseline | 1715130 bytes, 9c16a4f36485 |
| `e2e/fixtures/lab-report.png` | baseline | 18857 bytes, 7460a3fbfd76 |
| `e2e/fixtures/vitals-en.wav` | baseline | 216366 bytes, 26c074f70eca |
| `e2e/golden-path.spec.ts` | handoff, live QA | 7386 bytes, df1fe12d9449 |
| `e2e/helpers/demo.ts` | baseline | 338 bytes, 50e111228f57 |
| `e2e/print.spec.ts` | handoff, live QA | 2898 bytes, c74119982f2a |
| `e2e/visit-calendar.spec.ts` | baseline | 2386 bytes, ec276752495a |
| `e2e/voice-scribe.spec.ts` | handoff | 5023 bytes, 5288737aa0ed |

## lib

| Path | Scope | Snapshot |
| --- | --- | --- |
| `lib/ashaContact.ts` | handoff | 278 bytes, 35e0ba84dcc1 |
| `lib/auth.ts` | handoff, live QA | 2937 bytes, cfc5ec9ca7c0 |
| `lib/boundedBody.ts` | handoff | 1323 bytes, 1e0b7ba0ea55 |
| `lib/clinical.test.ts` | baseline | 3424 bytes, 6d29580fb7f6 |
| `lib/clinical.ts` | baseline | 6360 bytes, d52352826ae6 |
| `lib/clinicalLabels.ts` | baseline | 3673 bytes, 085861302ed6 |
| `lib/clinicalProtocols.ts` | baseline | 6828 bytes, 593b3f2c60e4 |
| `lib/clinicalRead.ts` | handoff | 332 bytes, ab873298a647 |
| `lib/clinicalSafety.test.ts` | handoff | 3588 bytes, f65686da9091 |
| `lib/consultation.test.ts` | handoff | 6361 bytes, ee16b9e3f711 |
| `lib/consultation.ts` | handoff | 10818 bytes, d9c6d6ec1d7b |
| `lib/deidentify.test.ts` | baseline | 4121 bytes, 1a25c636c6bf |
| `lib/deidentify.ts` | baseline | 5116 bytes, 60ba745c8984 |
| `lib/deleteDocument.test.ts` | handoff | 5234 bytes, fa2c582349da |
| `lib/demo-data.test.ts` | baseline | 4100 bytes, fd40ce173397 |
| `lib/demo-data.ts` | handoff | 46856 bytes, 57329173f2ad |
| `lib/demo.test.ts` | live QA | 1331 bytes, 65385d41f7b2 |
| `lib/demo.ts` | baseline | 1324 bytes, d116c479726d |
| `lib/demoConfig.test.ts` | baseline | 1244 bytes, bb0a0503c0e7 |
| `lib/doctorProfile.test.ts` | baseline | 3788 bytes, 64d26a9a67ff |
| `lib/documentFile.test.ts` | live QA | 866 bytes, 14a85e9cd0b0 |
| `lib/documentFile.ts` | live QA | 527 bytes, ce0517afd018 |
| `lib/features.test.ts` | baseline | 3576 bytes, 7f66bf6d2316 |
| `lib/followUp.ts` | baseline | 643 bytes, faf8f257995c |
| `lib/format.ts` | baseline | 3168 bytes, 5cebf7c7b43d |
| `lib/i18n/GLOSSARY.md` | baseline | 12609 bytes, a9a14875dc2b |
| `lib/i18n/actions.ts` | baseline | 565 bytes, 10c35c8d0b43 |
| `lib/i18n/config.ts` | baseline | 1148 bytes, e3c41c80465a |
| `lib/i18n/core.ts` | baseline | 2123 bytes, 1e56e000cb36 |
| `lib/i18n/define.ts` | baseline | 468 bytes, f33a8a3a3188 |
| `lib/i18n/i18n.test.ts` | baseline | 3789 bytes, 3b8413ef4f91 |
| `lib/i18n/index.ts` | baseline | 1099 bytes, 591dbba4a5e4 |
| `lib/i18n/intl.ts` | baseline | 442 bytes, 2215dc9b6346 |
| `lib/i18n/messages/auth.ts` | baseline | 15447 bytes, 09e5a4cef259 |
| `lib/i18n/messages/calls.ts` | baseline | 29210 bytes, f9c538453b23 |
| `lib/i18n/messages/clinical.ts` | baseline | 15628 bytes, 161b8ed6a64d |
| `lib/i18n/messages/common.ts` | baseline | 8599 bytes, 8af4676d1231 |
| `lib/i18n/messages/consult.ts` | baseline | 14218 bytes, cd24a3f3f33b |
| `lib/i18n/messages/delivery.ts` | baseline | 3289 bytes, ba05e0d6e899 |
| `lib/i18n/messages/documents.ts` | handoff | 15731 bytes, eeab348d2b01 |
| `lib/i18n/messages/index.ts` | baseline | 4117 bytes, 241fcfa39874 |
| `lib/i18n/messages/landing.ts` | baseline | 25492 bytes, 61ed02052e5c |
| `lib/i18n/messages/opd.ts` | baseline | 3822 bytes, 80025fa36495 |
| `lib/i18n/messages/patient-detail.ts` | baseline | 57568 bytes, fd46cea1d4c5 |
| `lib/i18n/messages/patients.ts` | baseline | 37245 bytes, b1d5e97b8d6a |
| `lib/i18n/messages/postnatal-summary.ts` | baseline | 21029 bytes, 4bc1a68db8b8 |
| `lib/i18n/messages/postnatal.ts` | baseline | 27866 bytes, 00a0ddcecf4c |
| `lib/i18n/messages/reports.ts` | live QA | 59141 bytes, 9d36fb03a7dc |
| `lib/i18n/messages/settings.ts` | baseline | 38298 bytes, 4bfc6d1a0dd7 |
| `lib/i18n/messages/shell.ts` | baseline | 16596 bytes, 66051007c474 |
| `lib/i18n/messages/today.ts` | baseline | 20048 bytes, 3fef68c36f33 |
| `lib/i18n/messages/visits.ts` | baseline | 36223 bytes, 289fb476d23c |
| `lib/i18n/parity.test.ts` | baseline | 2693 bytes, 941dcba4b7dc |
| `lib/i18n/provider.tsx` | baseline | 1182 bytes, 07ce051af28c |
| `lib/i18n/server.ts` | baseline | 787 bytes, 976eb7c56f50 |
| `lib/i18n/translate-client.ts` | baseline | 599 bytes, d1f0e8c0c4ca |
| `lib/i18n/translate.ts` | baseline | 882 bytes, 6d77b7749c71 |
| `lib/idempotency.test.ts` | baseline | 850 bytes, 9040f17aa612 |
| `lib/idempotency.ts` | baseline | 638 bytes, 256872c6b86b |
| `lib/labValues.test.ts` | baseline | 5747 bytes, 4e608f3d4b5e |
| `lib/labValues.ts` | live QA | 8857 bytes, 8b8ebc0f5bc8 |
| `lib/listenLink.test.ts` | baseline | 2833 bytes, 5de582af1423 |
| `lib/listenLink.ts` | baseline | 3247 bytes, 929113d391b7 |
| `lib/localAI.ts` | handoff | 2703 bytes, 302447e6174c |
| `lib/localOcr.ts` | handoff | 1327 bytes, b75a8361254e |
| `lib/localSpeech.ts` | handoff | 1830 bytes, ea8792fcf709 |
| `lib/nutritionDraft.ts` | handoff | 5617 bytes, 6d9577811656 |
| `lib/nutritionInput.ts` | handoff | 498 bytes, 4d427f439590 |
| `lib/obstetricQuestionnaire.test.ts` | handoff | 2583 bytes, e2ddd9b3abee |
| `lib/obstetricQuestionnaire.ts` | handoff | 9967 bytes, e7dd139fb806 |
| `lib/obstetricReportData.ts` | handoff | 21768 bytes, 6a26dad12fb2 |
| `lib/ocr.test.ts` | baseline | 1080 bytes, bbdb5fbe114f |
| `lib/ocr.ts` | handoff, live QA | 12417 bytes, 9c5df96f7d9b |
| `lib/ocrPages.ts` | handoff | 2801 bytes, de4f59c764e1 |
| `lib/ocrSave.ts` | handoff | 2325 bytes, 5cc98a4af13f |
| `lib/offlineI18n.ts` | baseline | 536 bytes, 296891b5b161 |
| `lib/offlineQueue.test.ts` | baseline | 10060 bytes, be311b7cdad1 |
| `lib/offlineQueue.ts` | baseline | 14423 bytes, c047e20030ff |
| `lib/offlineSubmit.ts` | baseline | 2500 bytes, 64e2e912c571 |
| `lib/paging.test.ts` | baseline | 483 bytes, 10be4e902c52 |
| `lib/paging.ts` | baseline | 497 bytes, e1e954871254 |
| `lib/passwordRecovery.test.ts` | baseline | 971 bytes, 6e971b31f9f4 |
| `lib/passwordRecovery.ts` | baseline | 1102 bytes, 6251f9e0afdb |
| `lib/postnatal.test.ts` | baseline | 12088 bytes, 6482d2e968a7 |
| `lib/postnatal.ts` | baseline | 8691 bytes, 24e048721bdb |
| `lib/postnatalData.ts` | baseline | 8130 bytes, f36371e18a66 |
| `lib/postnatalDemo.test.ts` | baseline | 5691 bytes, a97a1049ae16 |
| `lib/postnatalStatus.test.ts` | baseline | 2440 bytes, 9a890917db6f |
| `lib/pregnancy.test.ts` | baseline | 2179 bytes, 4137edfcae8e |
| `lib/pregnancy.ts` | baseline | 2410 bytes, e9e914784f08 |
| `lib/qaHardening.test.ts` | handoff | 1901 bytes, edf03ea130ea |
| `lib/questionnaireRisk.test.ts` | handoff | 6368 bytes, fa22c49dd893 |
| `lib/remainingSafety.test.ts` | handoff | 3573 bytes, da8fa15c84b3 |
| `lib/risk.test.ts` | baseline | 2192 bytes, 56ac89efd664 |
| `lib/risk.ts` | baseline | 1581 bytes, 960f0fc40ae1 |
| `lib/sarvamDocs.ts` | handoff | removed |
| `lib/sarvamStt.ts` | handoff | removed |
| `lib/schedule.test.ts` | baseline | 6842 bytes, aed3b17dcc3b |
| `lib/schedule.ts` | baseline | 3892 bytes, 83e4abfbcfd1 |
| `lib/sidebar.ts` | baseline | 276 bytes, 9108c0f85347 |
| `lib/snapshot.ts` | handoff | 6502 bytes, 52a96c9b5a9c |
| `lib/staffInvite.test.ts` | baseline | 6684 bytes, 820af42d76f9 |
| `lib/storageRollback.ts` | handoff | 750 bytes, 81d4b694d11d |
| `lib/supabase/admin.ts` | baseline | 701 bytes, 7e2af3458268 |
| `lib/supabase/claims.test.ts` | handoff | 2435 bytes, 2dbb9bd54d52 |
| `lib/supabase/claims.ts` | handoff | 1610 bytes, 1cf14351b02c |
| `lib/supabase/client.ts` | baseline | 274 bytes, cc413be8e1b0 |
| `lib/supabase/enums.ts` | baseline | 1226 bytes, 047c76d7acee |
| `lib/supabase/fetch.ts` | baseline | 388 bytes, 520cec968178 |
| `lib/supabase/middleware.ts` | handoff | 4780 bytes, a1fadd00cc48 |
| `lib/supabase/server.ts` | baseline | 1043 bytes, 09bf0b238f46 |
| `lib/supabase/types.ts` | handoff | 37836 bytes, 4cb077637cde |
| `lib/today.test.ts` | baseline | 1053 bytes, cf6c7ebdb0cd |
| `lib/today.ts` | baseline | 1616 bytes, e1f0a0437a34 |
| `lib/uuid.ts` | baseline | 564 bytes, d9c44e79cc2b |
| `lib/visitDate.test.ts` | baseline | 845 bytes, a44e497d9804 |
| `lib/visitDate.ts` | baseline | 315 bytes, 26fc2aad880f |
| `lib/voiceCounselor.test.ts` | baseline | 3492 bytes, 48610e80b929 |
| `lib/voiceCounselor.ts` | handoff | 34047 bytes, e907066fea21 |
| `lib/voiceScribe.test.ts` | baseline | 10862 bytes, 5f8b8f529bdb |
| `lib/voiceScribe.ts` | live QA | 15649 bytes, 92d8961333a1 |
| `lib/whatsapp.test.ts` | baseline | 5242 bytes, 54b32c642eb7 |
| `lib/whatsapp.ts` | live QA | 8579 bytes, 0f6a413eed87 |
| `lib/whatsappBot.test.ts` | handoff | 6543 bytes, e0ecd67f1e63 |
| `lib/whatsappBot.ts` | handoff | 15016 bytes, 729637753ab9 |

## public

| Path | Scope | Snapshot |
| --- | --- | --- |
| `public/icon.svg` | baseline | 357 bytes, beb73368d354 |
| `public/logo-120.jpg` | baseline | 3180 bytes, 223f65f4bef0 |
| `public/logo-80.jpg` | baseline | 1738 bytes, 2fb2e7a5cc7d |
| `public/logo.jpg` | baseline | 333105 bytes, 86f63d4c1f89 |
| `public/marketing/screenshot-calls-720.webp` | baseline | 15314 bytes, 2700dfe95609 |
| `public/marketing/screenshot-calls.jpg` | baseline | 58476 bytes, a847ca05f071 |
| `public/marketing/screenshot-patient-detail-720.webp` | baseline | 24304 bytes, 207b13a3a169 |
| `public/marketing/screenshot-patient-detail.jpg` | baseline | 89747 bytes, 0923293e6610 |
| `public/marketing/screenshot-patients-720.webp` | baseline | 22498 bytes, ab5277fd390a |
| `public/marketing/screenshot-patients.jpg` | baseline | 68005 bytes, 2d7e076f5dcf |
| `public/marketing/screenshot-today-720.webp` | baseline | 20092 bytes, f4ac26383c61 |
| `public/marketing/screenshot-today-958.webp` | baseline | 32236 bytes, 0553d55871f8 |
| `public/marketing/screenshot-today.jpg` | baseline | 67300 bytes, 829d2124a896 |

## Root

| Path | Scope | Snapshot |
| --- | --- | --- |
| `.env.example` | handoff, live QA | 2532 bytes, 92fd4931fa39 |
| `.gitignore` | live QA | 592 bytes, 0bab419e96c9 |
| `AGENTS.md` | baseline | 688 bytes, d273860cb120 |
| `AUDIT_REPORT.md` | handoff | 21372 bytes, b33defe5a95c |
| `DATABASE_MIGRATION_GUIDE.md` | live QA | 2821 bytes, 90ccbcac5d11 |
| `DOCTOR_TESTING_GUIDE.md` | live QA | 1926 bytes, 4961d651b9ca |
| `LAUNCH_CHECKLIST.md` | handoff | 11240 bytes, 9ab93054d37f |
| `QA_VERIFICATION.md` | handoff | 7946 bytes, 8b39ae71bb15 |
| `README.md` | handoff | 14068 bytes, 3ea37a66a758 |
| `RELEASE_READINESS.md` | live QA | 2777 bytes, b7f2d647d60a |
| `SECURITY_REVIEW.md` | live QA | 2903 bytes, fea8fcf2ca01 |
| `eslint.config.mjs` | live QA | 816 bytes, 6d79e07a6466 |
| `next.config.ts` | handoff | 2168 bytes, dab3c75eb895 |
| `package-lock.json` | live QA | 343441 bytes, 79362859efb2 |
| `package.json` | live QA | 1753 bytes, 6850b8b14445 |
| `playwright.config.ts` | live QA | 776 bytes, a0da809900b6 |
| `postcss.config.mjs` | baseline | 101 bytes, 7b299d3d3b16 |
| `proxy.ts` | baseline | 632 bytes, da00f8d8a1d9 |
| `tsconfig.json` | baseline | 700 bytes, fbff01604d6c |
| `vercel.json` | baseline | 25 bytes, 0eed0e120706 |
| `vitest.config.mts` | live QA | 340 bytes, 1837548eb6f8 |

## scripts

| Path | Scope | Snapshot |
| --- | --- | --- |
| `scripts/prepare-ocr-assets.mjs` | live QA | 2013 bytes, 53da66f5e266 |
| `scripts/seed.mjs` | baseline | 8816 bytes, 45a43d206621 |
| `scripts/smoke-keys.mjs` | handoff | 5228 bytes, 197732671737 |
| `scripts/validate-sql.mjs` | baseline | 826 bytes, f1929963fbac |

## supabase

| Path | Scope | Snapshot |
| --- | --- | --- |
| `supabase/.gitignore` | baseline | 80 bytes, eccd25cd50cd |
| `supabase/config.toml` | handoff | 16096 bytes, df7d5ab5bf66 |
| `supabase/migrations/20260924231336_matrusetu_schema.sql` | baseline | 21635 bytes, e129c28f26d2 |
| `supabase/migrations/20260924232303_rls_policy_perf.sql` | baseline | 3265 bytes, 510573df3479 |
| `supabase/migrations/20260924234250_ist_today.sql` | baseline | 2936 bytes, 80c7c6e2603e |
| `supabase/migrations/20260925000359_documents_storage.sql` | baseline | 1070 bytes, e90416153955 |
| `supabase/migrations/20261002000000_pregnancy_closure.sql` | baseline | 1332 bytes, a84f13eeb23f |
| `supabase/migrations/20261104000000_latest_visits_view.sql` | baseline | 991 bytes, 2e758e08c0ab |
| `supabase/migrations/20261105000000_client_request_id.sql` | baseline | 923 bytes, e0091f342777 |
| `supabase/migrations/20261106000000_patient_clinic_check.sql` | baseline | 2916 bytes, c54e73702d90 |
| `supabase/migrations/20261122000000_patient_obstetric_questionnaire.sql` | baseline | 312 bytes, bbf43c3f1a43 |
| `supabase/migrations/20261125000000_contact_reminder_outcome.sql` | baseline | 2404 bytes, 7db27ffb6ce3 |
| `supabase/migrations/20261126000000_atomic_registration_person_link.sql` | baseline | 3793 bytes, a09ad8e3f438 |
| `supabase/migrations/20261126000100_patient_contact_summary.sql` | baseline | 1060 bytes, 2f5fd6e02457 |
| `supabase/migrations/20261126000200_harden_security_definer_functions.sql` | baseline | 1476 bytes, a3bd37901b6c |
| `supabase/migrations/20261127000000_doctor_professional_details.sql` | baseline | 192 bytes, 7f16e9996d48 |
| `supabase/migrations/20261128000000_postnatal_care.sql` | baseline | 10494 bytes, c7008a8c6dc7 |
| `supabase/migrations/20261207000000_document_integrity.sql` | handoff | 4484 bytes, 8ac1f4157cf5 |
| `supabase/migrations/20261207000100_ocr_review.sql` | handoff | 332 bytes, 40157ae66791 |
| `supabase/migrations/20261207000200_nutrition_plans.sql` | handoff | 1203 bytes, 08fe0d5e61e8 |
| `supabase/migrations/20261207000300_clinical_access_guards.sql` | handoff | 4728 bytes, 0cd05e3fa5da |
| `supabase/migrations/20261207000400_atomic_patient_schedule.sql` | handoff | 4207 bytes, 936095ad13f3 |
| `supabase/migrations/20261207000500_document_identity_guard.sql` | handoff | 1162 bytes, 01bb5e97a206 |
| `supabase/migrations/20261207000600_document_patient_integrity.sql` | live QA | 1428 bytes, 4e609cce9b1c |
| `supabase/templates/staff-invite.html` | baseline | 233 bytes, 02686c906bff |
| `supabase/tests/document_integrity.sql` | handoff, live QA | 8815 bytes, 84a8d0a5921d |
