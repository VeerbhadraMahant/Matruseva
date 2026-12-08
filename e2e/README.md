# End-to-end tests

Run these scenarios with synthetic data in a throwaway worktree or deployment. Use a separate local Supabase instance for the database-backed golden path.

## Production build in demo mode

1. Run `npm ci`, `npm run ocr:assets` and `npm run build` with isolated configuration. Set DEMO_MODE=1 and set the Supabase URL to a loopback-only address. Point LOCAL_LLM_URL at a local Ollama service or leave local inference unavailable when exercising the browser Tesseract fallback.
2. Run `npm run start -- --hostname 127.0.0.1 --port 3117` with the same demo environment.
3. From another terminal, set DEMO_MODE=1 and PLAYWRIGHT_BASE_URL=http://127.0.0.1:3117, then run `npm run test:e2e`. Install the Playwright Chromium browser with `npx playwright install chromium`. An installed Chrome can be selected with PLAYWRIGHT_CHROMIUM_CHANNEL=chrome if the browser download is unavailable.

The demo UI tests write only to the local gitignored `.matrusetu-demo-store.json`. Use a fresh worktree or explicitly reset the disposable demo dataset before repeating assertions against the initial fixtures. The A4 summary spec attaches a synthetic PDF under the Playwright test output.

## Database golden path and local speech

Run only `npm run test:e2e -- e2e/golden-path.spec.ts` with an app started against the disposable Supabase project and DEMO_MODE=0. Set the local Supabase URL and the corresponding disposable test keys in the shell. The golden-path test checks that both the application and API use loopback origins.

Set RUN_VOICE_E2E=1 for the real local speech route and RUN_SCRIBE_E2E=1 for the full local consultation workflow. The consultation spec requires the configured local STT service, Ollama, and a local CONSULT_JOB_SECRET. The ordinary demo suite exercises the mocked transcript and service failure behavior.

## Fixture evidence

- `fixtures/lab-report.png` is a typed synthetic lab slip with Hb 10.5 g/dL and BP 120/80 mmHg. Document OCR uses local Tesseract or the configured local OCR service. Check every reported page outcome before accepting extraction.
- `fixtures/vitals-en.wav` is synthetic speech generated with Windows SAPI.
- Browser traces, PDFs, and demo store files remain outside commits.
