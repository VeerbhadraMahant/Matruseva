import { expect, test, type Page } from "@playwright/test";
import { demoSignIn, PATIENT } from "./helpers/demo";

async function openCounselling(page: Page) {
  await demoSignIn(page);
  await page.goto(`/patients/${PATIENT}/report`);
  await page.getByRole("button", { name: "Audio counselling", exact: true }).click();
  return page.getByRole("dialog");
}

test("the report plays Hindi, Marathi and Gujarati without installed voices", async ({ page, context, baseURL }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, "getVoices", { value: () => [] });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof start>) {
      const samples = this.buffer?.getChannelData(0);
      if (samples?.some((sample) => Math.abs(sample) > 0.01)) {
        const root = document.documentElement;
        root.dataset.counsellingAudio = String(Number(root.dataset.counsellingAudio ?? 0) + 1);
      }
      return start.apply(this, args);
    };
  });

  const requestedAssets = new Set<string>();
  const externalRequests: string[] = [];
  const base = new URL(baseURL ?? "http://localhost:3000").origin;
  let watching = false;
  context.on("request", (request) => {
    if (!watching) return;
    const url = new URL(request.url());
    if (url.origin !== base) externalRequests.push(url.origin);
    if (url.pathname.startsWith("/counselling-voice/")) requestedAssets.add(url.pathname);
  });
  const dialog = await openCounselling(page);
  watching = true;
  for (const [index, language] of ["Hindi", "Marathi", "Gujarati"].entries()) {
    await dialog.getByRole("button", { name: new RegExp(language) }).click();
    await dialog.getByRole("button", { name: "Play counselling audio" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-counselling-audio", String(index + 1), { timeout: 15_000 });
    await dialog.getByRole("button", { name: "Pause playback" }).click();
    await expect(dialog.getByText("Paused", { exact: true })).toBeVisible();
  }
  for (const language of ["hi", "mr", "gu"]) {
    expect([...requestedAssets].some((path) => path.endsWith(`/${language}_dict.gz`))).toBe(true);
  }
  expect(externalRequests).toEqual([]);
});

test("copies the reviewed counselling only after consent and opens a clean WhatsApp chat", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const dialog = await openCounselling(page);
  await dialog.getByRole("button", { name: "Copy counselling text" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/परामर्श संदेश/);

  await dialog.getByRole("button", { name: "Share on WhatsApp" }).click();
  const confirm = dialog.getByRole("checkbox", { name: /patient agreed/ });
  const openChat = "Open WhatsApp";
  await expect(dialog.getByRole("button", { name: openChat })).toBeDisabled();
  const message = dialog.getByRole("textbox", { name: "Counselling message to share" });
  await confirm.check();
  await message.fill("Synthetic reviewed counselling message");
  await expect(confirm).not.toBeChecked();
  await expect(dialog.getByRole("button", { name: openChat })).toBeDisabled();
  await confirm.check();

  const copy = dialog.getByRole("button", { name: "Copy reviewed message" });
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true, value: async () => { throw new Error("Clipboard denied for the test"); },
    });
  });
  await copy.click();
  await expect(dialog.getByRole("alert")).toContainText("Couldn’t copy");
  await expect(dialog.getByRole("button", { name: openChat })).toBeDisabled();
  await page.evaluate(() => Reflect.deleteProperty(navigator.clipboard, "writeText"));
  await copy.click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("Synthetic reviewed counselling message");
  const chat = dialog.getByRole("link", { name: openChat });
  await expect(chat).toHaveAttribute("href", /^https:\/\/wa\.me\/91\d{10}$/);
  // Exercise the clipboard action without opening a real WhatsApp conversation.
  await chat.evaluate((link) => link.addEventListener("click", (event) => event.preventDefault(), { once: true }));
  await chat.click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("Synthetic reviewed counselling message");
});

test("the browser speech assets are available to a patient without a staff session", async ({ request }) => {
  const worker = await request.get("/counselling-voice/worker.mjs", { maxRedirects: 0 });
  const wasm = await request.get("/counselling-voice/engine/wasm/espeak-ng.wasm", { maxRedirects: 0 });
  expect(worker.ok()).toBe(true);
  expect(wasm.headers()["content-type"]).toContain("application/wasm");
  expect((await wasm.body()).subarray(0, 4)).toEqual(Buffer.from([0, 97, 115, 109]));
});
