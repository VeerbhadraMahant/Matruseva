"use client";
import { useState } from "react";
import { updateAshaContact } from "@/app/(app)/patients/[id]/asha-actions";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/provider";
export function AshaContactEditor({ patientId, name, phone }: { patientId: string; name?: string; phone?: string }) {
  const router = useRouter();
  const t = useT();
  const [n, setName] = useState(name ?? ""); const [p, setPhone] = useState(phone ?? ""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  return <details className="print:hidden border rounded p-2"><summary>{t("reports.asha.summary")}</summary><label className="block">{t("reports.print.name")} <input maxLength={120} value={n} onChange={e => setName(e.target.value)} /></label><label className="block">{t("reports.print.phone")} <input type="tel" value={p} onChange={e => setPhone(e.target.value)} /></label><button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const r = await updateAshaContact(patientId,n,p); setMessage(r.error ?? t("reports.asha.saved")); if (!r.error) router.refresh(); } catch { setMessage(t("reports.asha.saveFailed")); } finally { setBusy(false); } }}>{t("reports.asha.save")}</button>{message && <p role="status">{message}</p>}</details>;
}
