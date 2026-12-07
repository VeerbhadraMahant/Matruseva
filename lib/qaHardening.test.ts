import { describe, it, expect } from "vitest";
import { boundedBody, boundedFormData, BodyTooLargeError } from "./boundedBody";
import { processPages, pageText, isPageCoverage } from "./ocrPages";

describe("QA safety follow-up", () => {
  it("rejects oversized bodies even without a Content-Length header", async () => {
    const req = new Request("http://localhost", { method: "POST", body: "123456" });
    await expect(boundedBody(req, 5)).rejects.toBeInstanceOf(BodyTooLargeError);
  });
  it("accepts a body at its exact limit and bounds multipart requests", async () => {
    const req = new Request("http://localhost", { method: "POST", body: "abc" });
    expect(new TextDecoder().decode(await boundedBody(req, 3))).toBe("abc");
    const data = new FormData(); data.append("file", new Blob(["abc"]), "test.txt");
    const form = new Request("http://localhost", { method: "POST", body: data });
    expect((await boundedFormData(form, 2048)).get("file")).toBeInstanceOf(File);
  });
  it("keeps partial text but prevents review completion when visual OCR failed", async () => {
    const result = await processPages(3, async page => ({ text: `page ${page}`, confidence: page === 2 ? null : 90, status: page === 2 ? "failed" : "read" }));
    expect(result.failedPages).toEqual([2]); expect(result.processedPages).toBe(2);
    expect(pageText(result)).toContain("Partial text (unverified):\npage 2");
    expect(pageText(result)).toContain("page 3"); expect(isPageCoverage(result)).toBe(true);
  });
  it("downgrades untrustworthy confidence even when an engine claims read", async () => {
    const result = await processPages(3, async page => ({ text: "text", confidence: [null, 20, NaN][page - 1], status: "read" }));
    expect(result.pages.map(p => p.status)).toEqual(["review", "review", "review"]);
    expect(isPageCoverage(result)).toBe(true);
  });
});
