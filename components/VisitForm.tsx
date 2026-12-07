"use client";

import { useState, useActionState, useTransition } from "react";
import type { ActionResult } from "@/app/(app)/patients/[id]/actions";
import { saveVisitAction } from "@/components/offlineActions";
import { SubmitButton } from "@/components/SubmitButton";
import { VoiceScribeModal } from "@/components/VoiceScribeModal";
import type { ParsedVitals } from "@/lib/voiceScribe";
import { Microphone, Warning } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import { bpFlag, hbFlag, fhrFlag, flagLabel } from "@/lib/clinical";
import { toISODate, todayInClinicTimezone } from "@/lib/today";

const initialState: ActionResult = { error: null };
const inputClass =
  "num min-h-9 w-full rounded-[var(--radius-buttons)] border border-[var(--color-border-strong)] bg-[var(--color-background)] px-2.5 py-1 text-[13px] text-[var(--color-foreground)] focus:border-[var(--color-primary)] focus:outline-none";
const labelClass = "mb-1 block text-[11px] font-semibold text-[var(--color-charcoal)]";

export function VisitForm({ patientId }: { patientId: string }) {
  const t = useT();
  const [state, formAction, isPending] = useActionState(saveVisitAction(patientId), initialState);
  const [, startSubmit] = useTransition();
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);

  // Controlled values for live CDSS protocol evaluation and voice auto-fill
  const [visitDate, setVisitDate] = useState(() => toISODate(todayInClinicTimezone()));
  const [bpSys, setBpSys] = useState<string>("");
  const [bpDia, setBpDia] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [hb, setHb] = useState<string>("");
  const [fhr, setFhr] = useState<string>("");
  const [fundalHeight, setFundalHeight] = useState<string>("");
  const [nextVisitDate, setNextVisitDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // A new result with no error means the visit was saved (or queued): clear the form so Save cannot create a duplicate.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.error === null) {
      setVisitDate(toISODate(todayInClinicTimezone()));
      setBpSys("");
      setBpDia("");
      setWeight("");
      setHb("");
      setFhr("");
      setFundalHeight("");
      setNextVisitDate("");
      setNotes("");
    }
  }

  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  const handleApplyVoiceVitals = (v: ParsedVitals) => {
    if (v.bpSys) setBpSys(String(v.bpSys));
    if (v.bpDia) setBpDia(String(v.bpDia));
    if (v.weight) setWeight(String(v.weight));
    if (v.hb) setHb(String(v.hb));
    if (v.fhr) setFhr(String(v.fhr));
    if (v.fundalHeight) setFundalHeight(String(v.fundalHeight));

    if (v.symptoms.length > 0) {
      const symptomNote = t("visits.form.voiceNote", { symptoms: v.symptoms.join(", ") });
      setNotes((prev) => (prev ? `${prev}\n${symptomNote}` : symptomNote));
    }
  };

  const bpAlert = bpFlag(bpSys ? parseInt(bpSys, 10) : null, bpDia ? parseInt(bpDia, 10) : null);
  const hbAlert = hbFlag(hb ? parseFloat(hb) : null);
  const fhrAlert = fhrFlag(fhr ? parseInt(fhr, 10) : null);

  return (
    <div className="space-y-3">
      {/* Voice Scribe Bar */}
      <div className="flex items-center justify-between rounded-[var(--radius-cards)] border border-[var(--color-border)] bg-[var(--color-surface-1)] p-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary-surface)] text-[var(--color-primary)]">
            <Microphone size={15} weight="bold" />
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[var(--color-foreground)]">
              {t("visits.scribe.barTitle")}
            </div>
            <div className="text-[10px] text-[var(--color-charcoal)]">
              {t("visits.scribe.barHint")}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsVoiceOpen(true)}
          className={`${buttonSecondary} min-h-8 px-3 text-[12px] gap-1.5`}
        >
          <Microphone size={14} weight="bold" className="text-[var(--color-primary)]" />
          <span>{t("visits.scribe.dictate")}</span>
        </button>
      </div>

      <VoiceScribeModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        onApplyVitals={handleApplyVoiceVitals}
      />

      {/* Clinical alerts: same rules and wording as the split-screen workspace */}
      {(bpAlert || hbAlert || fhrAlert) && (
        <div className="rounded-xl space-y-1 border border-[var(--color-overdue)] bg-[var(--color-overdue-surface)] p-2.5 text-[12px]">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--color-overdue)]">
            <Warning size={15} weight="fill" />
            {t("visits.split.abnormal")}
          </div>
          <ul className="list-inside list-disc space-y-0.5 text-[var(--color-foreground)]">
            {bpAlert && <li>{flagLabel(bpAlert, t)} ({bpSys}/{bpDia} mmHg)</li>}
            {hbAlert && <li>{flagLabel(hbAlert, t)} ({hb} g/dL)</li>}
            {fhrAlert && <li>{flagLabel(fhrAlert, t)} ({fhr} bpm)</li>}
          </ul>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={onSubmit} className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4" noValidate>
        <div>
          <label htmlFor="visitDate" className={labelClass}>
            {t("visits.form.visitDate")}
          </label>
          <input
            id="visitDate"
            name="visitDate"
            type="date"
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="bpSys" className={labelClass}>
            {t("visits.form.bpSys")}
          </label>
          <input
            id="bpSys"
            name="bpSys"
            type="number"
            value={bpSys}
            onChange={(e) => setBpSys(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="bpDia" className={labelClass}>
            {t("visits.form.bpDia")}
          </label>
          <input
            id="bpDia"
            name="bpDia"
            type="number"
            value={bpDia}
            onChange={(e) => setBpDia(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="weight" className={labelClass}>
            {t("visits.form.weight")}
          </label>
          <input
            id="weight"
            name="weight"
            type="number"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="hb" className={labelClass}>
            {t("visits.form.hb")}
          </label>
          <input
            id="hb"
            name="hb"
            type="number"
            step="0.1"
            value={hb}
            onChange={(e) => setHb(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="fhr" className={labelClass}>
            {t("visits.form.fhr")}
          </label>
          <input
            id="fhr"
            name="fhr"
            type="number"
            value={fhr}
            onChange={(e) => setFhr(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="fundalHeight" className={labelClass}>
            {t("visits.form.fundalHeight")}
          </label>
          <input
            id="fundalHeight"
            name="fundalHeight"
            type="number"
            step="0.1"
            value={fundalHeight}
            onChange={(e) => setFundalHeight(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="nextVisitDate" className={labelClass}>
            {t("visits.form.nextVisit")}
          </label>
          <input
            id="nextVisitDate"
            name="nextVisitDate"
            type="date"
            value={nextVisitDate}
            onChange={(e) => setNextVisitDate(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="col-span-2 sm:col-span-4 xl:col-span-2 2xl:col-span-4">
          <label htmlFor="notes" className={labelClass}>
            {t("visits.form.notes")}
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("visits.form.notesPlaceholder")}
            className={inputClass.replace("num ", "")}
          />
        </div>

        {state.error && (
          <p role="alert" className="col-span-2 text-[13px] text-[var(--color-overdue)] sm:col-span-4 xl:col-span-2 2xl:col-span-4 font-semibold">
            {state.error}
          </p>
        )}

        <div className="col-span-2 sm:col-span-4 xl:col-span-2 2xl:col-span-4">
          <SubmitButton pending={isPending}>{t("visits.form.save")}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
