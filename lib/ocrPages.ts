export type OcrPage = { page: number; text: string; confidence: number | null; status: "read" | "review" | "failed" };
export type PageCoverage = { totalPages: number; processedPages: number; failedPages: number[]; pages: OcrPage[] };
export async function processPages(totalPages: number, read: (page: number) => Promise<Omit<OcrPage, "page">>): Promise<PageCoverage> {
  if (!Number.isSafeInteger(totalPages) || totalPages < 1) throw new Error("Page count unavailable");
  const pages: OcrPage[] = [];
  for (let page = 1; page <= totalPages; page++) {
    try {
      const result = await read(page);
      if (typeof result.text !== "string" || !["read", "review", "failed"].includes(result.status)) throw new Error("Invalid page result");
      const confidence = typeof result.confidence === "number" && Number.isFinite(result.confidence) && result.confidence >= 0 && result.confidence <= 100 ? result.confidence : null;
      const status = !result.text.trim() || result.status === "failed" ? "failed" : result.status === "review" || confidence === null || confidence < 60 ? "review" : "read";
      pages.push({ ...result, page, confidence, status });
    } catch {
      pages.push({ page, text: "", confidence: null, status: "failed" });
    }
  }
  return { totalPages, processedPages: pages.filter(p => p.status !== "failed").length, failedPages: pages.filter(p => p.status === "failed").map(p => p.page), pages };
}
export function pageText(coverage: PageCoverage): string {
  return coverage.pages.map(p => `--- Page ${p.page} of ${coverage.totalPages} ---\n${p.status === "failed" ? `[Unreadable or incomplete — review original]${p.text ? `\nPartial text (unverified):\n${p.text}` : ""}` : p.text}`).join("\n\n");
}

/** Reject corrupt or inconsistent stored metadata instead of displaying a successful review. */
export function isPageCoverage(value: unknown): value is PageCoverage {
  if (!value || typeof value !== "object") return false;
  const c = value as Partial<PageCoverage>;
  if (!Number.isSafeInteger(c.totalPages) || !c.totalPages || c.totalPages < 1 || !Array.isArray(c.pages) || !Array.isArray(c.failedPages) || c.pages.length !== c.totalPages) return false;
  if (!c.pages.every((p, i) => p && p.page === i + 1 && typeof p.text === "string" && (p.confidence === null || (typeof p.confidence === "number" && Number.isFinite(p.confidence) && p.confidence >= 0 && p.confidence <= 100)) && ["read", "review", "failed"].includes(p.status) && (p.status === "failed" || Boolean(p.text.trim())))) return false;
  const failed = c.pages.filter(p => p.status === "failed").map(p => p.page);
  return c.processedPages === c.totalPages - failed.length && failed.length === c.failedPages.length && failed.every((n,i) => n === c.failedPages![i]);
}
