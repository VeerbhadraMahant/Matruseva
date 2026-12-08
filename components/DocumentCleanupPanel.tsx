"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { retryDocumentCleanup } from "@/app/(app)/documents/actions";
export function DocumentCleanupPanel({ paths }: { paths: string[] }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const router = useRouter();
  if (!paths.length) return null;
  return <section className="border border-amber-500 rounded p-3 space-y-2"><p role="alert">{paths.length} medical file cleanup item(s) require reconciliation.</p><button type="button" disabled={busy} className="border rounded p-2" onClick={async () => { setBusy(true); try { let failed = 0; for (const path of paths) { const result = await retryDocumentCleanup(path); if (result.error) failed++; } setMessage(failed ? `${failed} item(s) still require cleanup.` : "Cleanup reconciled."); router.refresh(); } catch { setMessage("Cleanup interrupted; retry."); } finally { setBusy(false); } }}>Retry safe cleanup</button>{message && <p role="status">{message}</p>}</section>;
}
