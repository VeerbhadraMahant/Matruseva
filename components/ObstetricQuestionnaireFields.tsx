"use client";

import { useState } from "react";
import {
  ClipboardText,
  CaretDown,
  CaretUp,
} from "@phosphor-icons/react";
import { card } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

export interface ObstetricQuestionnaireFieldsProps {
  defaultValues?: {
    previousDeliveryMode?: string;
    priorComplications?: string[];
    pastPregnancyLoss?: string;
    pastBirthWeight?: string;
    interpregnancyInterval?: string;
    familyComplications?: string[];
    chronicConditions?: string[];
    doctorNotes?: string;
    heightCm?: number;
    bookingWeightKg?: number;
    previousCaesareans?: string;
    multiplePregnancy?: string;
    hivStatus?: string;
    syphilisStatus?: string;
    hepBStatus?: string;
  };
}


/** Single-choice button group in the same look as the questions above; labelled for assistive tech. */
function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; label: string; alert?: boolean }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <span className="block text-[13px] font-bold text-[var(--color-foreground)]">{label}</span>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`p-2 text-left rounded-xl border text-xs transition cursor-pointer ${
              value === o.id
                ? o.alert
                  ? "border-red-400 bg-red-50 text-red-950 font-semibold ring-1 ring-red-400"
                  : "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ObstetricQuestionnaireFields({
  defaultValues,
}: ObstetricQuestionnaireFieldsProps) {
  const t = useT();
  const screeningOptions = [
    { id: "unknown", label: t("questionnaire.screenUnknown") },
    { id: "negative", label: t("questionnaire.negative") },
    { id: "positive", label: t("questionnaire.positive"), alert: true },
  ];
  const [isOpen, setIsOpen] = useState(true);

  const [deliveryMode, setDeliveryMode] = useState(
    defaultValues?.previousDeliveryMode || "unknown"
  );
  const [complications, setComplications] = useState<string[]>(
    defaultValues?.priorComplications || []
  );
  const [pregnancyLoss, setPregnancyLoss] = useState(
    defaultValues?.pastPregnancyLoss || "unknown"
  );
  const [birthWeight, setBirthWeight] = useState(
    defaultValues?.pastBirthWeight || "unknown"
  );
  const [interval, setInterval] = useState(
    defaultValues?.interpregnancyInterval || "unknown"
  );
  const [familyComp, setFamilyComp] = useState<string[]>(
    defaultValues?.familyComplications || []
  );
  const [chronic, setChronic] = useState<string[]>(
    defaultValues?.chronicConditions || []
  );
  const [doctorNotes, setDoctorNotes] = useState(
    defaultValues?.doctorNotes || ""
  );
  const [caesareans, setCaesareans] = useState(defaultValues?.previousCaesareans || "unknown");
  const [multiple, setMultiple] = useState(defaultValues?.multiplePregnancy || "unknown");
  const [hiv, setHiv] = useState(defaultValues?.hivStatus || "unknown");
  const [syphilis, setSyphilis] = useState(defaultValues?.syphilisStatus || "unknown");
  const [hepB, setHepB] = useState(defaultValues?.hepBStatus || "unknown");

  const toggleMultiSelect = (
    currentList: string[],
    setFn: (val: string[]) => void,
    item: string
  ) => {
    if (item === "none") {
      setFn(["none"]);
      return;
    }
    const filtered = currentList.filter((x) => x !== "none");
    if (filtered.includes(item)) {
      const next = filtered.filter((x) => x !== item);
      setFn(next);
    } else {
      setFn([...filtered, item]);
    }
  };

  const isPrimi = deliveryMode === "Primi";

  return (
    <fieldset className={`${card} overflow-hidden transition-all border-indigo-200/60`}>
      <legend className="sr-only">{t("questionnaire.legend")}</legend>

      {/* Header bar with toggle */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between text-left p-4 sm:p-5 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-pc-lilac)_80%,transparent)_0%,transparent_100%)] cursor-pointer select-none"
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white shadow-xs">
            <ClipboardText size={18} weight="bold" />
          </span>
          <span>
            <span className="text-[15px] font-bold text-[var(--color-foreground)] flex items-center gap-2">
              <span>{t("questionnaire.title")}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {t("questionnaire.badge")}
              </span>
            </span>
            <span className="block text-[12px] text-[var(--color-charcoal)]">
              {t("questionnaire.subtitle", { count: isPrimi ? 4 : 7 })}
            </span>
          </span>
        </span>

        {isOpen ? <CaretUp size={18} aria-hidden /> : <CaretDown size={18} aria-hidden />}
      </button>

      {/* Hidden inputs to feed formData cleanly */}
      <input type="hidden" name="q_previousDeliveryMode" value={deliveryMode} />
      <input type="hidden" name="q_priorComplications" value={JSON.stringify(complications)} />
      <input type="hidden" name="q_pastPregnancyLoss" value={pregnancyLoss} />
      <input type="hidden" name="q_pastBirthWeight" value={birthWeight} />
      <input type="hidden" name="q_interpregnancyInterval" value={interval} />
      <input type="hidden" name="q_familyComplications" value={JSON.stringify(familyComp)} />
      <input type="hidden" name="q_chronicConditions" value={JSON.stringify(chronic)} />
      <input type="hidden" name="q_previousCaesareans" value={caesareans} />
      <input type="hidden" name="q_multiplePregnancy" value={multiple} />
      <input type="hidden" name="q_hivStatus" value={hiv} />
      <input type="hidden" name="q_syphilisStatus" value={syphilis} />
      <input type="hidden" name="q_hepBStatus" value={hepB} />

      {/* Collapse with `hidden`, not unmount: unmounted inputs would drop out of the form and overwrite saved answers. */}
      {(
        <div hidden={!isOpen} className="p-5 space-y-5 border-t border-[var(--color-border)] bg-[var(--color-background)]">
          {/* Question 1: Delivery Mode */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
              1. {t("questionnaire.delivery")}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "unknown", label: t("questionnaire.unknown"), desc: t("questionnaire.unknownDesc") },
                { id: "Primi", label: t("questionnaire.primi"), desc: t("questionnaire.primiDesc") },
                { id: "NVD", label: t("questionnaire.nvd"), desc: t("questionnaire.nvdDesc") },
                { id: "LSCS", label: t("questionnaire.lscs"), desc: t("questionnaire.lscsDesc"), alert: true },
                { id: "Instrumental", label: t("questionnaire.instrumental"), desc: t("questionnaire.instrumentalDesc") },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={deliveryMode === m.id}
                  onClick={() => {
                    setDeliveryMode(m.id);
                    // Never infer a normal outcome or a pregnancy interval from delivery mode.
                    if (birthWeight === "na") setBirthWeight("unknown");
                    if (interval === "na") setInterval("unknown");
                  }}
                  className={`p-2.5 text-left rounded-xl border text-xs transition-all cursor-pointer ${
                    deliveryMode === m.id
                      ? m.alert
                        ? "border-red-400 bg-red-50/80 text-red-950 font-semibold ring-1 ring-red-400"
                        : "border-[var(--color-primary)] bg-[var(--color-primary-surface)]/70 text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface-1)] hover:bg-[var(--color-surface-2)] text-[var(--color-charcoal)]"
                  }`}
                >
                  <span className="block">{m.label}</span>
                  <span className="mt-0.5 block text-[10px]">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Question 2: Prior Complications */}
          {!isPrimi && (
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
                2. {t("questionnaire.complications")}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: "none", label: t("questionnaire.noneUneventful") },
                  { id: "preeclampsia", label: t("questionnaire.preeclampsia"), alert: true },
                  { id: "gdm", label: t("questionnaire.gdm"), alert: true },
                  { id: "pph", label: t("questionnaire.pph"), alert: true },
                  { id: "preterm", label: t("questionnaire.preterm"), alert: true },
                ].map((c) => {
                  const selected = complications.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`p-2 text-left rounded-xl border text-xs transition-all cursor-pointer ${
                        selected
                          ? c.alert
                            ? "border-amber-400 bg-amber-50/90 text-amber-950 font-semibold ring-1 ring-amber-400"
                            : "border-[var(--color-primary)] bg-[var(--color-primary-surface)]/70 text-[var(--color-foreground)] font-semibold"
                          : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleMultiSelect(complications, setComplications, c.id)}
                          className="h-3.5 w-3.5 accent-[var(--color-primary)] cursor-pointer"
                        />
                        <span>{c.label}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Question 3: {t("questionnaire.loss")} */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
              {isPrimi ? 2 : 3}. Past Pregnancy Loss
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "0", label: t("questionnaire.loss0") },
                { id: "1", label: t("questionnaire.loss1") },
                { id: "2+", label: t("questionnaire.loss2"), alert: true },
                { id: "stillbirth", label: t("questionnaire.stillbirth"), alert: true },
              ].map((loss) => (
                <button
                  key={loss.id}
                  type="button"
                  aria-pressed={pregnancyLoss === loss.id}
                  onClick={() => setPregnancyLoss(loss.id)}
                  className={`p-2.5 text-left rounded-xl border text-xs transition cursor-pointer ${
                    pregnancyLoss === loss.id
                      ? loss.alert
                        ? "border-red-400 bg-red-50 text-red-950 font-semibold ring-1 ring-red-400"
                        : "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                  }`}
                >
                  {loss.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 4: Prior Baby Birth Weight */}
          {!isPrimi && (
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
                4. {t("questionnaire.birthWeight")}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "normal", label: t("questionnaire.weightNormal") },
                  { id: "low", label: t("questionnaire.weightLow"), alert: true },
                  { id: "high", label: t("questionnaire.weightHigh"), alert: true },
                ].map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    aria-pressed={birthWeight === w.id}
                    onClick={() => setBirthWeight(w.id)}
                    className={`p-2 text-left rounded-xl border text-xs transition cursor-pointer ${
                      birthWeight === w.id
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Question 5: Interpregnancy Spacing */}
          {!isPrimi && (
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
                5. {t("questionnaire.interval")}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "<18m", label: t("questionnaire.intervalShort"), alert: deliveryMode === "LSCS" },
                  { id: "18m-5y", label: t("questionnaire.intervalOptimal") },
                  { id: ">5y", label: t("questionnaire.intervalLong") },
                ].map((int) => (
                  <button
                    key={int.id}
                    type="button"
                    aria-pressed={interval === int.id}
                    onClick={() => setInterval(int.id)}
                    className={`p-2 text-left rounded-xl border text-xs transition cursor-pointer ${
                      interval === int.id
                        ? int.alert
                          ? "border-red-400 bg-red-50 text-red-950 font-semibold ring-1 ring-red-400"
                          : "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                    }`}
                  >
                    {int.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Question 6: Family History */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
              {isPrimi ? 3 : 6}. {t("questionnaire.family")}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: "none", label: t("questionnaire.familyNone") },
                { id: "preeclampsia", label: t("questionnaire.familyPreeclampsia") },
                { id: "diabetes", label: t("questionnaire.familyDiabetes") },
                { id: "twins", label: t("questionnaire.familyTwins") },
                { id: "anemia", label: t("questionnaire.familyAnemia") },
              ].map((fam) => {
                const selected = familyComp.includes(fam.id);
                return (
                  <label
                    key={fam.id}
                    className={`p-2 text-left rounded-xl border text-xs transition cursor-pointer ${
                      selected
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMultiSelect(familyComp, setFamilyComp, fam.id)}
                        className="h-3.5 w-3.5 accent-[var(--color-primary)] cursor-pointer"
                      />
                      <span>{fam.label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Question 7: Pre-Existing Chronic Conditions */}
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[var(--color-foreground)]">
              {isPrimi ? 4 : 7}. {t("questionnaire.chronic")}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: "none", label: t("questionnaire.chronicNone") },
                { id: "hypertension", label: t("questionnaire.hypertension"), alert: true },
                { id: "thyroid", label: t("questionnaire.thyroid") },
                { id: "cardiac", label: t("questionnaire.cardiac"), alert: true },
                { id: "asthma_epilepsy", label: t("questionnaire.asthmaEpilepsy") },
              ].map((chr) => {
                const selected = chronic.includes(chr.id);
                return (
                  <label
                    key={chr.id}
                    className={`p-2 text-left rounded-xl border text-xs transition cursor-pointer ${
                      selected
                        ? chr.alert
                          ? "border-red-400 bg-red-50 text-red-950 font-semibold ring-1 ring-red-400"
                          : "border-[var(--color-primary)] bg-[var(--color-primary-surface)] text-[var(--color-foreground)] font-semibold ring-1 ring-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-1)] text-[var(--color-charcoal)]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMultiSelect(chronic, setChronic, chr.id)}
                        className="h-3.5 w-3.5 accent-[var(--color-primary)] cursor-pointer"
                      />
                      <span>{chr.label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* {t("questionnaire.highRisk")} */}
          <div className="space-y-4 border-t border-[var(--color-border)] pt-4">
            <h3 className="text-[13px] font-bold text-[var(--color-primary)]">High-risk intake (MoHFW)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="q_heightCm" className="block text-[12px] font-medium text-[var(--color-charcoal)]">
                  {t("questionnaire.height")}
                </label>
                <input
                  id="q_heightCm"
                  name="q_heightCm"
                  type="number"
                  inputMode="decimal"
                  min={120}
                  max={200}
                  step="any"
                  defaultValue={defaultValues?.heightCm ?? ""}
                  placeholder="120 - 200"
                  className="min-h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 text-xs focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="q_bookingWeightKg" className="block text-[12px] font-medium text-[var(--color-charcoal)]">
                  {t("questionnaire.bookingWeight")}
                </label>
                <input
                  id="q_bookingWeightKg"
                  name="q_bookingWeightKg"
                  type="number"
                  inputMode="decimal"
                  min={30}
                  max={200}
                  step="any"
                  defaultValue={defaultValues?.bookingWeightKg ?? ""}
                  placeholder="30 - 200"
                  className="min-h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 text-xs focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
            </div>
            <Segmented
              label={t("questionnaire.caesareans")}
              value={caesareans}
              onChange={setCaesareans}
              options={[
                { id: "0", label: t("questionnaire.none") },
                { id: "1", label: "1", alert: true },
                { id: "2+", label: t("questionnaire.twoPlus"), alert: true },
              ]}
            />
            <Segmented
              label={t("questionnaire.multiple")}
              value={multiple}
              onChange={setMultiple}
              options={[
                { id: "single", label: t("questionnaire.single") },
                { id: "twins", label: t("questionnaire.twins"), alert: true },
                { id: "triplets+", label: t("questionnaire.triplets"), alert: true },
              ]}
            />
            <h3 className="pt-1 text-[13px] font-bold text-[var(--color-primary)]">{t("questionnaire.screening")}</h3>
            <Segmented label={t("questionnaire.hiv")} value={hiv} onChange={setHiv} options={screeningOptions} />
            <Segmented label={t("questionnaire.syphilis")} value={syphilis} onChange={setSyphilis} options={screeningOptions} />
            <Segmented label={t("questionnaire.hepB")} value={hepB} onChange={setHepB} options={screeningOptions} />
          </div>

          {/* Additional Clinician Notes */}
          <div className="space-y-1">
            <label htmlFor="q_doctorNotes" className="block text-[12px] font-medium text-[var(--color-charcoal)]">
              {t("questionnaire.notes")}
            </label>
            <input
              id="q_doctorNotes"
              name="q_doctorNotes"
              type="text"
              placeholder={t("questionnaire.notesPlaceholder")}
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              className="min-h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 text-xs focus:border-[var(--color-primary)] focus:outline-none"
            />
          </div>
        </div>
      )}
    </fieldset>
  );
}
