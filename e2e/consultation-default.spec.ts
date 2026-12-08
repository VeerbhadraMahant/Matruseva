import { expect, test } from "@playwright/test";
import { demoSignIn, PATIENT } from "./helpers/demo";

test.skip(process.env.RUN_SCRIBE_E2E === "1", "requires the default server with full recording disabled");

test("the default release keeps consultation recording closed and allows manual notes", async ({ page }) => {
  await demoSignIn(page);
  await page.goto(`/patients/${PATIENT}`);
  await page.getByText("More", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Record consultation" })).toHaveCount(0);
  await page.goto(`/patients/${PATIENT}/consult`);
  await expect(page.getByRole("heading", { name: "404", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start recording" })).toHaveCount(0);
  await page.goto(`/patients/${PATIENT}`);
  const status = await page.evaluate(async () => (await fetch("/api/consultations/upload", { method: "POST" })).status);
  expect(status).toBe(404);
  await page.getByRole("link", { name: "Record visit", exact: true }).click();
  await expect(page.locator("#notes")).toBeEditable();
});
