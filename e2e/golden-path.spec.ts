import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function loadEnv() {
  if (!existsSync(join(process.cwd(), ".env"))) return;
  const text = readFileSync(join(process.cwd(), ".env"), "utf8").replace(/\r\n/g, "\n");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z_]+)=(.*)$/);
    if (match) process.env[match[1]] ??= match[2].trim();
  }
}
test.skip(process.env.DEMO_MODE === "1", "The golden path requires the disposable local Supabase stack.");

let admin: SupabaseClient;
test.beforeAll(() => {
  loadEnv();
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const applicationUrl = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
  const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
  if (url.protocol !== "http:" || !loopbackHosts.includes(url.hostname)
    || applicationUrl.protocol !== "http:" || !loopbackHosts.includes(applicationUrl.hostname)
    || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Golden-path tests require a loopback-only application and disposable Supabase project.");
  }
  admin = createClient(url.origin, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
});

const RUN_ID = Date.now();
const DOCTOR_EMAIL = `e2e.golden.${RUN_ID}@example.com`;
const PASSWORD = "TestPassword123!";
const CLINIC_NAME = `E2E Golden Path Clinic ${RUN_ID}`;
const PATIENT_NAME = `E2E Test Patient ${RUN_ID}`;

let clinicId: string | undefined;
let patientId: string | undefined;

test.afterAll(async () => {
  if (!admin) return;
  if (clinicId) {
    const { data: docs, error: listError } = await admin.from("documents").select("storage_path").eq("clinic_id", clinicId);
    expect(listError).toBeNull();
    if (docs?.length) {
      const { error } = await admin.storage.from("documents").remove(docs.map((doc) => doc.storage_path));
      expect(error).toBeNull();
    }
    const { error: planError } = await admin.from("nutrition_plans").delete().eq("clinic_id", clinicId);
    expect(planError).toBeNull();
    const { error } = await admin.from("clinics").delete().eq("id", clinicId);
    expect(error).toBeNull();
  }
  const { data } = await admin.auth.admin.listUsers();
  const user = data.users.find((u) => u.email === DOCTOR_EMAIL);
  if (user) {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    expect(error).toBeNull();
  }
});

test("signup, patient care, nutrition approval, document filing and follow-up use the local clinic", async ({
  page,
}) => {
  test.setTimeout(240_000);
  // --- Signup ---
  await page.goto("/signup");
  await page.fill("input[name=email]", DOCTOR_EMAIL);
  await page.fill("input[name=password]", PASSWORD);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await page.waitForURL("**/onboarding");

  // --- Onboarding ---
  await page.fill("input[name=clinicName]", CLINIC_NAME);
  await page.fill("input[name=doctorFullName]", "Dr. E2E");
  await page.click("button[type=submit]");
  await page.waitForURL("**/today");

  const clinic = await admin.from("clinics").select("id").eq("name", CLINIC_NAME).single();
  clinicId = clinic.data?.id;
  expect(clinicId).toBeTruthy();

  // --- Register a patient whose LMP is 14 weeks in the past: the booking,
  // dating scan and NT scan windows already closed before "today" (the
  // registration date), so they should come back "Missed" (late booking),
  // not "Overdue" — overdue only applies to items whose window was still
  // open when the schedule was generated. See lib/schedule.test.ts. ---
  await page.goto("/patients/new");
  const lmp = new Date();
  lmp.setDate(lmp.getDate() - 14 * 7);
  await page.fill("input[name=name]", PATIENT_NAME);
  await page.fill("input[name=lmp]", lmp.toISOString().slice(0, 10));
  await page.locator("#gravida").fill("2");
  await page.locator("#para").fill("0");
  await page.getByRole("button", { name: "Register & generate schedule" }).click();
  await page.waitForURL(/\/patients\/[0-9a-f-]+$/);
  patientId = page.url().split("/patients/")[1];

  await page.getByText("More", { exact: true }).click();
  await page.getByRole("button", { name: "Edit patient & dating", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Edit patient & pregnancy dating" });
  await expect(edit.locator("#gravida")).toHaveValue("2");
  await expect(edit.locator("#para")).toHaveValue("0");
  await expect(edit.locator("#lmp")).toHaveAttribute("max", /^\d{4}-\d{2}-\d{2}$/);
  await edit.locator("#gravida").fill("");
  await edit.getByRole("button", { name: "Save & recalculate" }).click();
  await expect(edit).toBeHidden();
  const edited = await admin.from("patients").select("gravida, para").eq("id", patientId).single();
  expect(edited.error).toBeNull();
  expect(edited.data).toEqual({ gravida: null, para: 0 });

  const bookingRow = page.getByRole("row", { name: /Booking visit \+ labs/i });
  await expect(bookingRow.getByText("Missed")).toBeVisible();
  const ntScanRow = page.getByRole("row", { name: /NT scan \+ double marker/i });
  await expect(ntScanRow.getByText("Missed")).toBeVisible();
  const missed = await admin.from("care_events").select("name").eq("patient_id", patientId).eq("skipped_reason", "late_booking");
  expect(missed.error).toBeNull();
  expect(missed.data?.map((event) => event.name)).toEqual(expect.arrayContaining([
    expect.stringMatching(/booking visit/i),
    expect.stringMatching(/dating.*scan/i),
    expect.stringMatching(/NT scan/i),
  ]));
  const anomalyScanRow = page.getByRole("row", { name: /Anomaly scan/i });
  await expect(anomalyScanRow.getByText("Upcoming")).toBeVisible();

  // --- Also record a visit with a stale next-visit date, so this patient
  // becomes "at risk" for the /today and /calls checks later. ---
  await page.getByRole("link", { name: "Record visit", exact: true }).click();
  await page.locator("#bpSys").fill("118");
  await page.locator("#bpDia").fill("76");
  await page.locator("#nextVisitDate").fill(isoDaysAgo(10));
  await page.getByRole("button", { name: "Save visit", exact: true }).click();
  await expect(page.getByRole("row", { name: /118\/76/ })).toBeVisible();

  const openNutrition = async () => {
    const button = page.getByRole("button", { name: "Nutrition & diet plan", exact: true });
    if (!(await button.isVisible())) await page.getByText("More", { exact: true }).click();
    await button.click();
    return page.getByRole("dialog", { name: "Personalised nutrition and anaemia plan" });
  };
  const nutrition = await openNutrition();
  await expect(nutrition.getByText(/Hemoglobin: Not recorded/)).toBeVisible();
  for (const [language, missingHb] of [
    ["hi", /हीमोग्लोबिन उपलब्ध नहीं है/],
    ["mr", /हिमोग्लोबिन नोंदलेले नाही/],
  ] as const) {
    await nutrition.getByLabel("Draft language").selectOption(language);
    await nutrition.getByRole("button", { name: "Generate draft" }).click();
    await expect(nutrition.getByLabel("Editable plan")).toHaveValue(missingHb);
    await expect(nutrition.getByRole("button", { name: "Confirm & save plan" })).toBeDisabled();
  }
  await nutrition.getByLabel("Draft language").selectOption("en");
  await nutrition.getByRole("button", { name: "Generate draft" }).click();
  await expect(nutrition.getByLabel("Editable plan")).toHaveValue(/hemoglobin not provided/i);
  const planText = "Synthetic clinician-reviewed nutrition draft for browser verification.";
  await nutrition.getByLabel("Editable plan").fill(planText);
  const savePlan = nutrition.getByRole("button", { name: "Confirm & save plan" });
  await expect(savePlan).toBeDisabled();
  await nutrition.getByRole("checkbox", { name: /I am the treating doctor/ }).check();
  await savePlan.click();
  await expect(nutrition.getByText("Clinician-reviewed plan saved.")).toBeVisible();
  const { data: plan, error: planError } = await admin.from("nutrition_plans")
    .select("hb, plan, source, reviewed_by").eq("patient_id", patientId).single();
  expect(planError).toBeNull();
  const doctor = await admin.from("profiles").select("id").eq("clinic_id", clinicId).eq("role", "doctor").single();
  expect(doctor.error).toBeNull();
  expect(plan).toMatchObject({ hb: null, plan: planText, source: "general", reviewed_by: doctor.data?.id });
  await page.goto(`/patients/${patientId}`);
  const reopenedNutrition = await openNutrition();
  await reopenedNutrition.getByRole("button", { name: "Load latest saved plan" }).click();
  await expect(reopenedNutrition.getByLabel("Editable plan")).toHaveValue(planText);
  await expect(reopenedNutrition.getByText("Clinician-reviewed plan", { exact: true })).toBeVisible();

  // --- Document capture: inject a synthetic canvas image with known text
  // (no fixture asset needed), verify OCR recognizes it and it's searchable. ---
  await page.goto("/documents");
  await page.getByLabel(/I am authorized to process these clinical documents/).check();
  const ocrText = `MATRUSETU E2E ${RUN_ID}`;
  await injectTestImage(page, "input[type=file]", ocrText);
  await expect(page.getByText(/Extracted — doctor review required/)).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText("Extracted — unverified")).toBeVisible({ timeout: 10_000 });

  await page.goto(`/documents?q=${encodeURIComponent(String(RUN_ID))}`);
  await expect(page.getByText("Extracted — unverified")).toBeVisible();

  // --- Assign it to the patient and link it to the anomaly scan care event,
  // which should mark that event done. ---
  await page.getByRole("textbox", { name: /Search patient by name/ }).fill(PATIENT_NAME);
  await page.getByRole("button", { name: PATIENT_NAME, exact: false }).click();
  await page.locator("select[name=careEventId]").selectOption({ label: "Complete: Anomaly scan (TIFFA)" });
  await page.getByRole("button", { name: "Assign", exact: true }).click();
  await expect(page.getByRole("button", { name: "Assign", exact: true })).toHaveCount(0);

  await page.goto(`/patients/${patientId}`);
  await expect(anomalyScanRow.getByText("Done")).toBeVisible();

  // --- Follow-up: this patient (stale next-visit date) should be "at risk"
  // on /today and appear in the /calls queue. ---
  await page.goto("/today");
  await expect(page.getByRole("region", { name: "Patients due today" }).getByRole("link", { name: "1 At risk" })).toBeVisible();

  await page.goto("/calls");
  const callRow = page.locator("li", { hasText: PATIENT_NAME });
  await expect(callRow).toBeVisible();
  await callRow.getByRole("button", { name: "Log outcome" }).click();
  await callRow.getByRole("combobox", { name: "Outcome" }).selectOption("no_answer");
  await callRow.getByRole("button", { name: "Log", exact: true }).click();
  await expect(callRow.getByText("No answer", { exact: true }).and(callRow.locator("span"))).toBeVisible();

  // Exercise the actual PostgREST row cap on the worklist read.
  const dueDate = isoDaysAgo(2);
  const { error: bulkEventError } = await admin.from("care_events").insert(
    Array.from({ length: 1001 }, (_, index) => ({
      patient_id: patientId,
      clinic_id: clinicId,
      name: `Synthetic overdue item ${index + 1}`,
      kind: "test",
      due_from: dueDate,
      due_to: dueDate,
    })),
  );
  expect(bulkEventError).toBeNull();
  const { count, error: countError } = await admin.from("care_event_status").select("id", { count: "exact", head: true })
    .eq("patient_id", patientId).eq("status", "overdue");
  expect(countError).toBeNull();
  expect(count).toBeGreaterThan(1000);
  await page.goto("/patients");
  const patientRow = page.getByRole("row", { name: new RegExp(PATIENT_NAME) });
  await expect(patientRow.getByText(`${count} overdue`, { exact: true })).toBeVisible();
  await page.goto(`/patients/${patientId}`);
  await expect(page.getByText(`${count} overdue`, { exact: true })).toBeVisible();

  const postpartumName = `E2E Postnatal Patient ${RUN_ID}`;
  const { data: postpartum, error: postpartumError } = await admin.from("patients").insert({
    clinic_id: clinicId,
    name: postpartumName,
    status: "delivered",
    pregnancy_status: "delivered",
    delivery_date: dueDate,
    delivery_mode: "NVD",
  }).select("id").single();
  expect(postpartumError).toBeNull();
  const { error: newbornError } = await admin.from("newborns").insert({
    patient_id: postpartum?.id, clinic_id: clinicId, birth_date: dueDate, birth_order: 1, birth_weight_kg: 3,
  });
  expect(newbornError).toBeNull();
  const { error: postnatalVisitError } = await admin.from("postnatal_visits").insert({
    patient_id: postpartum?.id, clinic_id: clinicId, code: "PNC_D3", due_from: dueDate, due_to: isoDaysAgo(0),
  });
  expect(postnatalVisitError).toBeNull();
  await page.goto("/today");
  const postpartumLink = page.getByRole("region", { name: "Postnatal follow-up" })
    .getByRole("link", { name: new RegExp(postpartumName) });
  await postpartumLink.click();
  await page.getByRole("button", { name: "Record Day 3 check" }).click();
  const visit = page.getByRole("dialog");
  await visit.getByLabel("Notes", { exact: true }).fill("Synthetic postnatal visit.");
  await visit.getByRole("button", { name: "Save visit" }).click();
  await expect(visit).toBeHidden();
  const completed = await admin.from("postnatal_visits").select("completed_at, completed_by")
    .eq("patient_id", postpartum?.id).eq("code", "PNC_D3").single();
  expect(completed.error).toBeNull();
  expect(completed.data?.completed_at).toBeTruthy();
  expect(completed.data?.completed_by).toBe(doctor.data?.id);
  await page.getByRole("button", { name: "View or edit Day 3 check" }).click();
  await visit.getByLabel("Notes", { exact: true }).fill("Synthetic postnatal visit updated.");
  await visit.getByRole("button", { name: "Save visit" }).click();
  await expect(visit).toBeHidden();
  const revised = await admin.from("postnatal_visits").select("completed_at, completed_by, notes")
    .eq("patient_id", postpartum?.id).eq("code", "PNC_D3").single();
  expect(revised.error).toBeNull();
  expect(revised.data).toEqual({ ...completed.data, notes: "Synthetic postnatal visit updated." });
});

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

async function injectTestImage(page: Page, inputSelector: string, text: string) {
  await page.locator(inputSelector).evaluate(async (input: HTMLInputElement, text: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 200;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 800, 200);
    ctx.fillStyle = "black";
    ctx.font = "36px Arial";
    ctx.fillText(text, 40, 100);
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
    const file = new File([blob], "e2e-test.png", { type: "image/png" });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, text);
}
