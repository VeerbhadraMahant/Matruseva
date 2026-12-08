"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmDocumentReview } from "@/app/(app)/documents/actions";
import { isPageCoverage, type PageCoverage } from "@/lib/ocrPages";
import { useT } from "@/lib/i18n/provider";
import { ExtractedValues } from "./ExtractedValues";

export function OcrPageReview({ id, coverage, reviewed, doctor }: { id: string; coverage: unknown; reviewed: boolean; doctor: boolean }) {
  const t = useT();
  if (!isPageCoverage(coverage)) return <p className="text-amber-800">{t("documents.review.coverageMissing")}</p>;
  return <PageReview key={JSON.stringify(coverage)} id={id} data={coverage} reviewed={reviewed} doctor={doctor} />;
}

function PageReview({ id, data, reviewed, doctor }: { id: string; data: PageCoverage; reviewed: boolean; doctor: boolean }) {
  const router = useRouter();
  const t = useT();
  const [checked, setChecked] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <section className="space-y-2 text-sm">
    <p role="status" className="font-semibold">{t("documents.review.pagesRead", { processed: data.processedPages, total: data.totalPages })} {t(reviewed ? "documents.review.doctorReviewed" : "documents.review.unverified")}</p>
    {data.pages.map(p => <details key={p.page} className="border rounded p-2">
      <summary>{t(p.status === "failed" ? "documents.review.page.failed" : p.status === "review" ? "documents.review.page.review" : "documents.review.page.read", { n: p.page, total: data.totalPages })}</summary>
      {p.status !== "read" && <p role="alert" className="text-amber-800">{t("documents.review.pageAlert", { n: p.page })}</p>}
      <pre className="whitespace-pre-wrap break-words">{p.text || t("documents.review.noText")}</pre>
      <ExtractedValues text={p.text} />
      {doctor && !reviewed && <label><input type="checkbox" checked={checked.includes(p.page)} onChange={e => setChecked(prev => e.target.checked ? [...prev, p.page] : prev.filter(n => n !== p.page))} /> {t("documents.review.compared")}</label>}
    </details>)}
    {doctor && !reviewed && <button type="button" disabled={busy || checked.length !== data.totalPages || data.failedPages.length > 0} className="border rounded p-2 disabled:opacity-50" onClick={async () => { setBusy(true); setError(""); try { const res = await confirmDocumentReview(id, checked, data); if (res.error) setError(res.error); else router.refresh(); } catch { setError(t("documents.review.saveFailed")); } finally { setBusy(false); } }}>{t("documents.review.confirm")}</button>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </section>;
}
