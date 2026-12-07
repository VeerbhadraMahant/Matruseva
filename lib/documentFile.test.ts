import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { matchesDocumentMime } from "./documentFile";

describe("clinical upload file signatures", () => {
  it("accepts the bundled real synthetic PNG and rejects a mismatched declared JPEG", async () => {
    const bytes = await readFile(new URL("../e2e/fixtures/lab-report.png", import.meta.url));
    const blob = new Blob([new Uint8Array(bytes)]);
    expect(await matchesDocumentMime(blob, "image/png")).toBe(true);
    expect(await matchesDocumentMime(blob, "image/jpeg")).toBe(false);
  });

  it("rejects a blank file or unrelated content before attempting OCR", async () => {
    expect(await matchesDocumentMime(new Blob([]), "application/pdf")).toBe(false);
    expect(await matchesDocumentMime(new Blob(["synthetic text"]), "image/png")).toBe(false);
  });
});
