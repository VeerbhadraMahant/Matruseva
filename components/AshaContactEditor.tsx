"use client";
import { useState } from "react";
import { updateAshaContact } from "@/app/(app)/patients/[id]/asha-actions";
import { useRouter } from "next/navigation";
export function AshaContactEditor({ patientId, name, phone }: { patientId: string; name?: string; phone?: string }) {
  const router = useRouter();
  const [n, setName] = useState(name ?? ""); const [p, setPhone] = useState(phone ?? ""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  return <details className="print:hidden border rounded p-2"><summary>Add/edit ASHA contact</summary><label className="block">Name <input maxLength={120} value={n} onChange={e => setName(e.target.value)} /></label><label className="block">Phone <input type="tel" value={p} onChange={e => setPhone(e.target.value)} /></label><button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const r = await updateAshaContact(patientId,n,p); setMessage(r.error ?? "Saved"); if (!r.error) router.refresh(); } catch { setMessage("Contact could not be saved"); } finally { setBusy(false); } }}>Save contact</button>{message && <p role="status">{message}</p>}</details>;
}
