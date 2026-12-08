import { expect, test, type Page } from "@playwright/test";
import { demoSignIn, PATIENT } from "./helpers/demo";

async function storedQueueCount(page: Page, previousUser?: string): Promise<number> {
  return page.evaluate(async (userId) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("matrusetu-offline", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("queue", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<number>((resolve, reject) => {
        const transaction = db.transaction("queue", userId ? "readwrite" : "readonly");
        const store = transaction.objectStore("queue");
        if (userId) store.put({
          id: crypto.randomUUID(),
          userId,
          type: "visit",
          patientId: "synthetic-offline-fixture",
          payload: { notes: "Synthetic queued draft" },
          createdAt: Date.now(),
          status: "failed",
          attempts: 1,
          lastError: "Synthetic error",
          nextAttemptAt: 0,
        });
        const count = store.count();
        transaction.oncomplete = () => resolve(count.result);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }, previousUser);
}

test("a shared browser discards foreign offline drafts and clears the current draft on confirmed sign-out", async ({ page }) => {
  await page.goto("/manifest.webmanifest");
  expect(await storedQueueCount(page, "synthetic-previous-user")).toBe(1);
  await demoSignIn(page);
  const patientPath = `/patients/${PATIENT}`;
  await page.addInitScript(() => {
    addEventListener("pageshow", () => {
      if (sessionStorage.getItem("qa-check-history") && document.body.innerText.includes("Pooja Deshmukh")) {
        sessionStorage.setItem("qa-stale-chart", "1");
      }
    });
  });
  await page.goto(`${patientPath}?history=qa`);
  const chart = await page.goto(patientPath);
  await expect(page.getByRole("heading", { name: "Pooja Deshmukh", exact: true })).toBeVisible();
  expect(chart?.headers()["cache-control"]).toContain("no-store");
  const routeData = await page.evaluate(async (path) => {
    const response = await fetch(path, { headers: { RSC: "1" } });
    return {
      cacheControl: response.headers.get("cache-control"),
      contentType: response.headers.get("content-type"),
      includesPatient: (await response.text()).includes("Pooja Deshmukh"),
    };
  }, patientPath);
  expect(routeData.contentType).toContain("text/x-component");
  expect(routeData.cacheControl).toContain("no-store");
  expect(routeData.includesPatient).toBe(true);
  await expect.poll(() => storedQueueCount(page)).toBe(0);
  expect(await storedQueueCount(page, "demo-doctor-id")).toBe(1);

  const signOut = page.getByRole("button", { name: "Sign out", exact: true }).first();
  page.once("dialog", (dialog) => dialog.dismiss());
  await signOut.click();
  await expect(page).toHaveURL(new RegExp(`${patientPath}$`));
  expect(await storedQueueCount(page)).toBe(1);

  page.once("dialog", (dialog) => dialog.accept());
  await signOut.click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await storedQueueCount(page)).toBe(0);
  await page.evaluate(() => sessionStorage.setItem("qa-check-history", "1"));
  await page.goBack();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("heading", { name: "Pooja Deshmukh", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("qa-stale-chart"))).toBeNull();
  await page.goto(patientPath);
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
});

test("the production service worker removes the retired cache and shows the offline notice instead of a patient chart", async ({ page, context }) => {
  await page.goto("/manifest.webmanifest");
  await page.evaluate(async () => {
    const oldCache = await caches.open("pages");
    await oldCache.put("/patients/synthetic-retired-cache", new Response("Synthetic retired page"));
  });
  await demoSignIn(page);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/\/sw\.js(?:\?|$)/);
  await expect.poll(() => page.evaluate(() => caches.has("pages"))).toBe(false);
  const patientPath = `/patients/${PATIENT}`;
  await page.goto(patientPath);
  await expect(page.getByRole("heading", { name: "Pooja Deshmukh", exact: true })).toBeVisible();
  expect(await page.evaluate(async (path) => Boolean(await caches.match(path)), patientPath)).toBe(false);

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.getByRole("heading", { name: "You're offline", exact: true })).toBeVisible();
    await expect(page.getByText("Pooja Deshmukh", { exact: true })).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
  await page.goto(patientPath, { waitUntil: "commit" });
  await expect(page.getByRole("heading", { name: "Pooja Deshmukh", exact: true })).toBeVisible();
});
