"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmDocumentReview } from "@/app/(app)/documents/actions";
import { isPageCoverage, type PageCoverage } from "@/lib/ocrPages";
import { ExtractedValues } from "./ExtractedValues";

export function OcrPageReview({ id, coverage, reviewed, doctor }: { id: string; coverage: unknown; reviewed: boolean; doctor: boolean }) {
  if (!isPageCoverage(coverage)) return <p className="text-amber-800">Page coverage not recorded. Retry OCR and review the original.</p>;
  return <PageReview key={JSON.stringify(coverage)} id={id} data={coverage} reviewed={reviewed} doctor={doctor} />;
}

function PageReview({ id, data, reviewed, doctor }: { id: string; data: PageCoverage; reviewed: boolean; doctor: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <section className="space-y-2 text-sm">
    <p role="status" className="font-semibold">{data.processedPages} of {data.totalPages} pages read. {reviewed ? "Doctor reviewed" : "Unverified OCR — compare every page with original."}</p>
    {data.pages.map(p => <details key={p.page} className="border rounded p-2">
      <summary>Page {p.page} of {data.totalPages} — {p.status === "failed" ? "unreadable" : p.status === "review" ? "manual review needed" : "extracted"}</summary>
      {p.status !== "read" && <p role="alert" className="text-amber-800">Page {p.page} requires manual review or retry.</p>}
      <pre className="whitespace-pre-wrap break-words">{p.text || "No text extracted"}</pre>
      <ExtractedValues text={p.text} />
      {doctor && !reviewed && <label><input type="checkbox" checked={checked.includes(p.page)} onChange={e => setChecked(prev => e.target.checked ? [...prev, p.page] : prev.filter(n => n !== p.page))} /> I compared this page and its extracted fields with the original.</label>}
    </details>)}
    {doctor && !reviewed && <button type="button" disabled={busy || checked.length !== data.totalPages || data.failedPages.length > 0} className="border rounded p-2 disabled:opacity-50" onClick={async () => { setBusy(true); setError(""); try { const res = await confirmDocumentReview(id, checked, data); if (res.error) setError(res.error); else router.refresh(); } catch { setError("Review could not be saved. Retry."); } finally { setBusy(false); } }}>Doctor Review &amp; Confirm Extracted Fields</button>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </section>;
}
