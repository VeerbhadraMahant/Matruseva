"use client";
import { useState } from "react";
import { PatientDetailDialog } from "@/components/PatientDetailDialog";
import type { NutritionPatientData } from "@/components/NutritionDietModal";
import { nutritionInput } from "@/lib/nutritionInput";
import { generateNutritionDraft, saveNutritionPlan, latestNutritionPlan } from "@/app/(app)/patients/[id]/nutrition-actions";
import { patientWhatsAppLink } from "@/lib/whatsapp";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

export function NutritionDietModal({ data, onClose }: { data: NutritionPatientData; onClose: () => void }) {
  const t = useT();
  const { hb, trimester } = nutritionInput(data.hb, data.trimester);
  const [language, setLanguage] = useState<"en" | "hi" | "mr">("en");
  const [preferences, setPreferences] = useState("");
  const [restrictions, setRestrictions] = useState("");
  const [plan, setPlan] = useState("");
  const [source, setSource] = useState<"local_ai" | "general" | "manual">("manual");
  const [confirmed, setConfirmed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const input = { hb, trimester, preferences, restrictions, language };
  const invalidate = () => { setConfirmed(false); setSaved(false); };
  const shareText = `Clinician-reviewed nutrition plan\n${plan}`;
  const shareUrl = data.phone ? patientWhatsAppLink(data.phone, shareText) : null;
  return <PatientDetailDialog label={t("patientDetail.nutrition.aria")} onClose={onClose}>
    <div className="p-5 space-y-4 bg-white text-slate-900 overflow-y-auto max-h-[90dvh] w-full max-w-3xl">
      <h2 className="text-lg font-bold">{t("patientDetail.nutrition.title")}</h2>
      <p className="text-amber-800 font-semibold">
        {saved ? (source === "local_ai" ? "Clinician-reviewed plan · AI-assisted" : "Clinician-reviewed plan") : "AI-assisted draft — verify clinically"}
      </p>
      <p>Hemoglobin: {hb === null ? "Not recorded" : `${hb} g/dL`} · Trimester: {trimester ?? "Not recorded"}</p>
      {(hb === null || trimester === null) && <p role="alert">General trimester draft only — missing clinical inputs. Enter confirmed measurements in the patient visit before individualized advice.</p>}
      {hb !== null && hb < 7 && <p role="alert" className="text-red-800 font-bold">Recorded low hemoglobin requires prompt clinician evaluation; diet alone is not a treatment plan.</p>}
      <label className="block">Draft language <select value={language} disabled={busy} onChange={e => { setLanguage(e.target.value as typeof language); invalidate(); }}><option value="en">English</option><option value="hi">Hindi</option><option value="mr">Marathi</option></select></label>
      <label className="block">Food preferences / availability<textarea className="border rounded w-full" maxLength={1000} value={preferences} disabled={busy} onChange={e => { setPreferences(e.target.value); invalidate(); }} /></label>
      <label className="block">Allergies, dietary restrictions and clinical considerations (do not enter identifiers)<textarea className="border rounded w-full" maxLength={1000} value={restrictions} disabled={busy} onChange={e => { setRestrictions(e.target.value); invalidate(); }} /></label>
      <div className="flex gap-2 flex-wrap">
        <button type="button" className={buttonPrimary} disabled={busy} onClick={async () => { setBusy(true); setMessage(""); invalidate(); try { const result = await generateNutritionDraft(data.patientId, input); if ("error" in result) setMessage(result.error); else { setPlan(result.plan); setSource(result.source); if (result.source === "general") setMessage("Local model unavailable or clinical inputs missing; general draft only. Verify language and tailor clinically."); } } catch { setMessage("Draft unavailable. Enter a manual plan."); } finally { setBusy(false); } }}>Generate draft</button>
        <button type="button" className={buttonSecondary} disabled={busy} onClick={async () => { setBusy(true); setMessage(""); invalidate(); try { const result = await latestNutritionPlan(data.patientId); if (result.error) setMessage(result.error); else if (result.plan) { setPlan(result.plan.text); setSource(result.plan.source); setSaved(true); } else setMessage("No saved plan."); } catch { setMessage("Saved plan unavailable"); } finally { setBusy(false); } }}>Load latest saved plan</button>
      </div>
      <label className="block">Editable plan<textarea rows={10} className="border rounded w-full" maxLength={10000} value={plan} disabled={busy} onChange={e => { setPlan(e.target.value); invalidate(); }} /></label>
      <label className="flex gap-2"><input type="checkbox" checked={confirmed} disabled={busy || !plan.trim()} onChange={e => { setConfirmed(e.target.checked); setSaved(false); }} /> I am the treating doctor and have checked the measurements, contraindications, language and advice.</label>
      <div className="flex gap-2 flex-wrap">
        <button type="button" className={buttonPrimary} disabled={busy || !confirmed || !plan.trim()} onClick={async () => { setBusy(true); setMessage(""); try { const result = await saveNutritionPlan(data.patientId, input, plan, source, confirmed); setSaved(!result.error); setMessage(result.error ?? "Clinician-reviewed plan saved."); } catch { setMessage("Could not save plan"); } finally { setBusy(false); } }}>Confirm &amp; save plan</button>
        {saved && shareUrl && <a className={buttonSecondary} href={shareUrl} target="_blank" rel="noreferrer">Share approved plan</a>}
        {saved && <button type="button" className={buttonSecondary} onClick={async () => { try { await navigator.clipboard.writeText(shareText); setMessage("Copied"); } catch { setMessage("Copy failed; select the text manually"); } }}>Copy approved plan</button>}
        <button type="button" className={buttonSecondary} onClick={onClose}>{t("common.close")}</button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  </PatientDetailDialog>;
}
