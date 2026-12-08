import { expect, test, type Page } from "@playwright/test";
import { demoSignIn } from "./helpers/demo";

/** /api/voice-vitals and /api/ocr must reject anonymous and malformed requests. Needs DEMO_MODE=1 for the signed-in half. */

// Chromium sends the secure loopback demo cookie on same-origin requests.
function postFromBrowser(page: Page, route: string, upload?: { field: string; name: string; type: string; size: number }) {
  return page.evaluate(async ({ route, upload }) => {
    const form = new FormData();
    form.set("lang", "en-IN");
    if (upload) {
      form.set(upload.field, new Blob([new Uint8Array(upload.size)], { type: upload.type }), upload.name);
    }
    const response = await fetch(route, { method: "POST", body: form });
    return response.status;
  }, { route, upload });
}

for (const route of ["/api/voice-vitals", "/api/ocr"]) {
  test(`${route}: anonymous POST does not succeed`, async ({ playwright, baseURL }) => {
    const anon = await playwright.request.newContext({ baseURL });
    const res = await anon.post(route, {
      multipart: {
        audio: { name: "a.webm", mimeType: "audio/webm", buffer: Buffer.alloc(4000, 1) },
        file: { name: "a.png", mimeType: "image/png", buffer: Buffer.alloc(4000, 1) },
        lang: "en-IN",
      },
      maxRedirects: 0,
    });
    expect([301, 302, 303, 307, 308, 401, 403]).toContain(res.status());
    await anon.dispose();
  });

  test(`${route}: signed-in empty or invalid body gets a 4xx`, async ({ page }) => {
    await demoSignIn(page);
    expect(await postFromBrowser(page, route)).toBe(400);
    const bad = await postFromBrowser(page, route, {
      field: route === "/api/ocr" ? "file" : "audio",
      name: "x.txt",
      type: "text/plain",
      size: 5,
    });
    expect(bad).toBe(415);
  });
}

test("/api/ocr: oversize upload gets a 4xx", async ({ page }) => {
  await demoSignIn(page);
  expect(await postFromBrowser(page, "/api/ocr", {
    field: "file", name: "big.png", type: "image/png", size: 4_400_001,
  })).toBe(413);
});

test("/api/voice-vitals: oversize clip gets a 4xx", async ({ page }) => {
  await demoSignIn(page);
  expect(await postFromBrowser(page, "/api/voice-vitals", {
    field: "audio", name: "big.webm", type: "audio/webm", size: 3_000_001,
  })).toBe(413);
});

test("/api/voice-vitals: configuration is private and only exposes a capability flag", async ({ page, request }) => {
  const anonymous = await request.get("/api/voice-vitals", { maxRedirects: 0 });
  expect([301, 302, 303, 307, 308, 401, 403]).toContain(anonymous.status());
  await demoSignIn(page);
  const signedIn = await page.evaluate(async () => {
    const response = await fetch("/api/voice-vitals");
    return { status: response.status, headers: response.headers.get("cache-control"), body: await response.json() };
  });
  expect(signedIn.status).toBe(200);
  expect(signedIn.headers).toContain("no-store");
  expect(signedIn.body).toEqual({ localServer: expect.any(Boolean) });
});
