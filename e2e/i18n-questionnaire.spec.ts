import { expect, test } from "@playwright/test";
import { demoSignIn, PATIENT } from "./helpers/demo";
import { messages } from "../lib/i18n/messages";
import { LOCALES, LOCALE_NATIVE_NAMES, LOCALE_COOKIE } from "../lib/i18n/config";

test("switching questionnaire language preserves entered answers", async ({ page }) => {
  await demoSignIn(page);
  await page.goto("/patients/new");
  const form = page.locator("fieldset").filter({ has: page.locator('input[name="q_previousDeliveryMode"]') });
  await form.getByRole("button").filter({ hasText: messages.en["questionnaire.nvd"] }).click();
  await form.getByRole("button", { name: messages.en["questionnaire.loss1"], exact: true }).click();
  let previous: "en" | "hi" | "mr" = "en";
  for (const locale of ["hi", "mr", "en"] as const) {
    await page.getByRole("button", { name: LOCALE_NATIVE_NAMES[previous], exact: true }).first().click();
    await page.getByRole("radio", { name: LOCALE_NATIVE_NAMES[locale], exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const d = messages[locale];
    await expect(form.getByText(d["questionnaire.title"], { exact: true })).toBeVisible();
    await expect(form.getByText(d["questionnaire.highRisk"], { exact: true })).toBeVisible();
    await expect(form.getByText(d["questionnaire.screening"], { exact: true })).toBeVisible();
    await expect(form.getByRole("button").filter({ hasText: d["questionnaire.nvd"] })).toHaveAttribute("aria-pressed", "true");
    await expect(form.locator('input[name="q_previousDeliveryMode"]')).toHaveValue("NVD");
    await expect(form.locator('input[name="q_pastPregnancyLoss"]')).toHaveValue("1");
    if (locale !== "en") await expect(form.getByText(messages.en["questionnaire.title"], { exact: true })).toHaveCount(0);
    previous = locale;
  }
});

for (const locale of LOCALES) {
  test("core page headings use locale " + locale, async ({ page, context, baseURL }) => {
    test.setTimeout(120_000);
    await demoSignIn(page);
    await context.addCookies([{ name: LOCALE_COOKIE, value: locale, url: baseURL ?? "http://localhost:3000" }]);
    const routes = [
      ["/patients", "patients.title"],
      ["/patients/new", "patients.new.title"],
      ["/calls", "calls.title"],
      ["/documents", "documents.title"],
      ["/opd", "opd.title"],
      ["/scan", "patients.scan.title"],
      ["/settings", "settings.profile.title"],
      ["/patients/" + PATIENT + "/report", "reports.dossier.heading"],
      ["/patients/" + PATIENT + "/consult", "consult.title"],
      ["/offline", "shell.offlinePage.title"],
    ] as const;
    for (const [path, key] of routes) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { name: messages[locale][key], exact: true }).first(), path).toBeVisible();
    }
  });
}
