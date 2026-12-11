import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { demoSignIn, PATIENT } from "./helpers/demo";

/**
 * Visit-form voice scribe with Chrome's fake microphone playing fixtures/vitals-en.wav
 * ("BP one twenty by eighty, weight fifty eight kilo, haemoglobin ten point five").
 * Default run mocks /api/voice-vitals (free). RUN_VOICE_E2E=1 calls the configured local speech service instead.
 * Needs DEMO_MODE=1.
 */

const audio = path.resolve(__dirname, "fixtures/vitals-en.wav");
const REAL = process.env.RUN_VOICE_E2E === "1";
const ON_DEVICE = process.env.RUN_DEVICE_VOICE_E2E === "1";

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${audio}`],
  },
});

async function openScribe(page: Page) {
  await demoSignIn(page);
  await page.goto(`/patients/${PATIENT}`);
  await page.getByRole("button", { name: "Dictate vitals" }).click();
  const dialog = page.getByRole("dialog", { name: "ASHA voice-to-vitals AI scribe" });
  await expect(dialog).toBeVisible();
  await dialog.locator("select").selectOption("en-IN");
  return dialog;
}

async function recordClip(page: Page, dialog: ReturnType<Page["getByRole"]>) {
  await dialog.getByRole("button", { name: "Start dictating" }).click();
  await expect(dialog.getByText(/Recording/)).toBeVisible();
  await page.waitForTimeout(REAL || ON_DEVICE ? 9_000 : 3_000); // the fixture is ~7 s
  await dialog.getByRole("button", { name: "Stop recording" }).click();
}

test("mocked transcript: parser fills rows and Apply fills the visit form", async ({ page }) => {
  test.skip(REAL, "real-API mode runs the other test");
  await page.route("**/api/voice-vitals", (route) =>
    route.fulfill({ json: route.request().method() === "GET"
      ? { localServer: true }
      : { transcript: "BP one twenty by eighty, weight fifty eight kilo, haemoglobin ten point five" } }),
  );
  const dialog = await openScribe(page);
  await recordClip(page, dialog);

  await expect(dialog.getByLabel("BP sys (mmHg)")).toHaveValue("120");
  await expect(dialog.getByLabel("BP dia (mmHg)")).toHaveValue("80");
  await expect(dialog.getByLabel("Weight", { exact: true })).toHaveValue("58");
  await expect(dialog.getByLabel("Haemoglobin", { exact: true })).toHaveValue("10.5");

  await dialog.getByRole("button", { name: "Verify all" }).click();
  await dialog.getByRole("button", { name: /^Apply \d+ verified$/ }).click();
  await expect(dialog).toBeHidden();

  await expect(page.locator("#bpSys")).toHaveValue("120");
  await expect(page.locator("#bpDia")).toHaveValue("80");
  await expect(page.locator("#weight")).toHaveValue("58");
  await expect(page.locator("#hb")).toHaveValue("10.5");

  // Applying dictation must leave the native calendar available and preserve
  // its selection when the visit is saved and the patient record reloads.
  const nextVisit = page.getByLabel("Next visit", { exact: true });
  await expect(nextVisit).toHaveAttribute("type", "date");
  const nextDate = new Date(Date.now() + 14 * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  await nextVisit.fill(nextDate);
  const note = `Voice calendar regression ${Date.now()}`;
  await page.locator("#notes").fill(note);
  await page.getByRole("button", { name: "Save visit", exact: true }).click();
  await expect(page.getByRole("row", { name: new RegExp(note) })).toContainText("120/80");
  await page.reload();
  await expect(page.getByText("Next visit", { exact: true }).and(page.locator("p")).locator("..")).toContainText(
    new Date(`${nextDate}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
  );
});

test("recording never sticks on transcribing; ends in values or a clear error", async ({ page }) => {
  if (!REAL) await page.route("**/api/voice-vitals", (route) => route.fulfill(route.request().method() === "GET"
    ? { json: { localServer: true } }
    : { status: 502, json: { code: "failed" } }));
  const dialog = await openScribe(page);
  await recordClip(page, dialog);

  await expect(dialog.getByText("Transcribing your dictation…")).toBeHidden({ timeout: 60_000 });
  await expect(dialog.getByRole("button", { name: "Record again" })).toBeEnabled();
  // Either extracted values or an alert; never a silent blank.
  await expect(dialog.getByRole("alert").or(dialog.getByText(/Extracted values/))).toBeVisible();
});

test("an expired session does not open the microphone", async ({ page }) => {
  const dialog = await openScribe(page);
  await dialog.getByLabel("Spoken dictation transcript:").fill("BP 120/80");
  await dialog.getByRole("checkbox", { name: /verified: blood pressure/i }).check();
  await page.route("**/api/voice-vitals", (route) => route.fulfill({ status: 401, json: { code: "unauthorized" } }));
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      document.body.dataset.microphoneRequested = "yes";
      throw new Error("Unexpected microphone request");
    };
  });
  await dialog.getByRole("button", { name: "Record again" }).click();
  await expect(dialog.getByRole("alert")).toContainText(/session/i);
  await expect(page.locator("body")).not.toHaveAttribute("data-microphone-requested");
  await expect(dialog.getByLabel("Spoken dictation transcript:")).toBeEditable();
  await expect(dialog.getByLabel("Spoken dictation transcript:")).toHaveValue("");
  await expect(dialog.getByRole("button", { name: "Verify a value to apply" })).toBeDisabled();
});

test("local speech: 120/80, 58 kg, Hb 10.5", async ({ page }) => {
  test.skip(!REAL, "requires local speech service; set RUN_VOICE_E2E=1");
  test.setTimeout(120_000);
  const dialog = await openScribe(page);
  await recordClip(page, dialog);

  await expect(dialog.getByText("Transcribing your dictation…")).toBeHidden({ timeout: 60_000 });
  await expect(dialog.getByLabel("BP sys (mmHg)")).toHaveValue("120");
  await expect(dialog.getByLabel("BP dia (mmHg)")).toHaveValue("80");
  await expect(dialog.getByLabel("Weight", { exact: true })).toHaveValue("58");
  await expect(dialog.getByLabel("Haemoglobin", { exact: true })).toHaveValue("10.5");
});

test.describe("browser speech on a host without a speech server", () => {
  test("uses a browser transcript and only applies verified values", async ({ page }) => {
    const dialog = await openScribe(page);
    await dialog.locator("select").selectOption("hi-IN");
    const uploads: string[] = [];
    await page.route("**/api/voice-vitals", (route) => {
      if (route.request().method() !== "GET") uploads.push(route.request().method());
      return route.fulfill({ json: { localServer: false } });
    });
    await page.evaluate(() => {
      class TestSpeechWorker extends EventTarget {
        postMessage({ samples, language }: { samples: Float32Array; language: string }) {
          const data = samples instanceof Float32Array && samples.length > 0 && language === "hi-IN"
            ? { kind: "result", transcript: "बी पी एकसो बीस बटा अस्सी, वजन अट्ठावन किलो, हीमोगलोबिन दस दशमलव पाँच" }
            : { kind: "error" };
          queueMicrotask(() => this.dispatchEvent(new MessageEvent("message", { data })));
        }
        terminate() {}
      }
      window.Worker = TestSpeechWorker as unknown as typeof Worker;
    });
    await recordClip(page, dialog);
    await expect(dialog.getByLabel("BP sys (mmHg)")).toHaveValue("120");
    await expect(dialog.getByLabel("Weight", { exact: true })).toHaveValue("58");
    await expect(dialog.getByRole("button", { name: "Verify all" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Verify a value to apply" })).toBeDisabled();
    await dialog.getByRole("checkbox", { name: "Verified: Blood pressure" }).check();
    await dialog.getByRole("button", { name: "Apply 1 verified" }).click();
    await expect(page.locator("#bpSys")).toHaveValue("120");
    await expect(page.locator("#weight")).toHaveValue("");
    expect(uploads).toEqual([]);
  });

  test("keeps the audio on the device when the model fails to download", async ({ page, context }) => {
    const uploads: string[] = [];
    const requests: string[] = [];
    context.on("request", (request) => {
      if (request.url().endsWith("/api/voice-vitals") && request.method() !== "GET") uploads.push(request.method());
    });
    await page.route("**/api/voice-vitals", (route) => route.fulfill({ json: { localServer: false } }));
    await context.route("https://huggingface.co/**", (route) => {
      requests.push(route.request().method());
      return route.abort();
    });
    const dialog = await openScribe(page);
    await recordClip(page, dialog);

    await expect(dialog.getByRole("alert")).toContainText("This device couldn’t transcribe the recording");
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.every((method) => method === "GET" || method === "HEAD")).toBe(true);
    expect(uploads).toEqual([]);
    await expect(dialog.getByLabel("Spoken dictation transcript:")).toBeEditable();
  });

  test("on-device model: extracts the fixture for verification without uploading audio", async ({ page, context }) => {
    test.skip(!ON_DEVICE, "downloads real model assets; set RUN_DEVICE_VOICE_E2E=1 on a host with no speech server");
    test.setTimeout(240_000);
    const uploads: string[] = [];
    context.on("request", (request) => {
      if (request.method() === "POST" && (request.url().endsWith("/api/voice-vitals") || new URL(request.url()).origin !== new URL(page.url()).origin)) {
        uploads.push(request.url());
      }
    });
    const dialog = await openScribe(page);
    await recordClip(page, dialog);

    await expect(dialog.getByLabel("Spoken dictation transcript:")).not.toHaveValue("", { timeout: 185_000 });
    await expect(dialog.getByLabel("BP sys (mmHg)")).toHaveValue("120");
    await expect(dialog.getByLabel("BP dia (mmHg)")).toHaveValue("80");
    await expect(dialog.getByLabel("Weight", { exact: true })).toHaveValue("58");
    await expect(dialog.getByLabel("Haemoglobin", { exact: true })).toHaveValue("10.5");
    await expect(dialog.getByRole("button", { name: "Verify a value to apply" })).toBeDisabled();
    expect(uploads).toEqual([]);
  });
});
