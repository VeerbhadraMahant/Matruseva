# Supervised doctor acceptance testing

Use the isolated synthetic environment. Ask participating clinicians to compare results with the original synthetic charts and documents. Record expected results, observed behavior, build SHA and stop conditions. Substitute synthetic examples for all identifiable records and screenshots.

| Scenario | Acceptance check |
| --- | --- |
| Empty or unavailable patient chart | Missing Hb, measurements, pregnancy dates, history and contacts remain explicit. A read failure blocks printed clinical status. Follow-up attendance has a distinct label. |
| Multiple-page or handwritten document | Every page has a recorded outcome. Review the original, check English, Hindi and Marathi transcription, and verify that failed or changed extraction requires fresh review. |
| Nutrition with unknown data | Switch languages, enter synthetic diet constraints, exercise model-offline operation, edit the plan and confirm it with a doctor account. Reopen the plan and confirm review and provenance. Staff cannot approve a plan. |
| Voice notes | Test local transcription if configured and manual entry when it is unavailable. Verify the transcript against the audio before copying any clinical fields. |
| Printing | Print ordinary records as one portrait A4 summary at 100% with browser headers and footers off. Inspect a long dossier on paper for continuations, margins, missing values and all recorded alerts. |
| OPD, postnatal, follow-up and privacy | Check doctor and staff actions with a second clinic present. Use a narrow phone, tablet and desktop. Check safe browsing on a shared device and disabled external sharing. |

Clinicians should approve the actual protocols, draft wording, and translations before accepting clinical use. Obtain clinic release-owner and privacy review through the normal approval process. Send only synthetic identifiers and test evidence when reporting defects.

Local speech trials produced wrong contact digits or missing readings in the Hindi–English consultation. Use manual entry for supervised clinical acceptance. Evaluate the optional speech workflow separately with synthetic audio before enabling it in a clinic.

For nutrition sign-off, record the build, draft language, synthetic measurements and restrictions, the approved wording and the clinician's name and decision. Review Hindi, Marathi and English with someone fluent in each language. Record missing inputs, model fallback and doctor approval as separate cases.
