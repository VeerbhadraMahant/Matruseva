"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/provider";
import { retryDocumentCleanup } from "@/app/(app)/documents/actions";
export function DocumentCleanupPanel({ paths }: { paths: string[] }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const router = useRouter(); const t = useT();
  if (!paths.length) return null;
  return <section className="border border-amber-500 rounded p-3 space-y-2"><p role="alert">{t("documents.cleanup.pending", { count: paths.length })}</p><button type="button" disabled={busy} className="border rounded p-2" onClick={async () => { setBusy(true); try { let failed = 0; for (const path of paths) { const result = await retryDocumentCleanup(path); if (result.error) failed++; } setMessage(failed ? t("documents.cleanup.stillPending", { count: failed }) : t("documents.cleanup.done")); router.refresh(); } catch { setMessage(t("documents.cleanup.interrupted")); } finally { setBusy(false); } }}>{t("documents.cleanup.retry")}</button>{message && <p role="status">{message}</p>}</section>;
}
