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
  await expect.poll(() => storedQueueCount(page)).toBe(0);
  expect(await storedQueueCount(page, "demo-doctor-id")).toBe(1);

  const signOut = page.getByRole("button", { name: "Sign out", exact: true }).first();
  page.once("dialog", (dialog) => dialog.dismiss());
  await signOut.click();
  await expect(page).toHaveURL(/\/today$/);
  expect(await storedQueueCount(page)).toBe(1);

  page.once("dialog", (dialog) => dialog.accept());
  await signOut.click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await storedQueueCount(page)).toBe(0);
  await page.goto(`/patients/${PATIENT}`);
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
});

test("the production service worker removes the retired page cache and leaves patient navigation uncached", async ({ page }) => {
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
});
