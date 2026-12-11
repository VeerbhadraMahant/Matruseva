/**
 * Patient Obstetric Questionnaire Schema & Helper Utilities
 * Standardized for Indian Antenatal Care (FOGSI / PMSMA protocols).
 */

import { z } from "zod";
import type { PastObstetricHistory, FamilyPregnancyHistory } from "./obstetricReportData";

export interface ObstetricQuestionnaireData {
  previousDeliveryMode: "Primi" | "NVD" | "LSCS" | "Instrumental" | "unknown";
  priorComplications: string[]; // ["preeclampsia", "gdm", "pph", "preterm", "none"]
  pastPregnancyLoss: "0" | "1" | "2+" | "stillbirth" | "unknown";
  pastBirthWeight: "normal" | "low" | "high" | "na" | "unknown";
  interpregnancyInterval: "<18m" | "18m-5y" | ">5y" | "na" | "unknown";
  familyComplications: string[]; // ["preeclampsia", "diabetes", "twins", "anemia", "none"]
  chronicConditions: string[]; // ["hypertension", "thyroid", "cardiac", "asthma_epilepsy", "none"]
  doctorNotes?: string;
  // MoHFW high-risk intake fields. Optional: questionnaires saved before they existed lack them.
  heightCm?: number;
  bookingWeightKg?: number;
  previousCaesareans?: "0" | "1" | "2+" | "unknown";
  multiplePregnancy?: "single" | "twins" | "triplets+" | "unknown";
  hivStatus?: ScreeningStatus;
  syphilisStatus?: ScreeningStatus;
  hepBStatus?: ScreeningStatus;
}

export type ScreeningStatus = "unknown" | "negative" | "positive";

export const DEFAULT_OBSTETRIC_QUESTIONNAIRE: ObstetricQuestionnaireData = {
  previousDeliveryMode: "unknown",
  priorComplications: [],
  pastPregnancyLoss: "unknown",
  pastBirthWeight: "unknown",
  interpregnancyInterval: "unknown",
  familyComplications: [],
  chronicConditions: [],
  doctorNotes: "",
  previousCaesareans: "unknown",
  multiplePregnancy: "unknown",
  hivStatus: "unknown",
  syphilisStatus: "unknown",
  hepBStatus: "unknown",
};

export const obstetricQuestionnaireSchema = z.object({
  previousDeliveryMode: z.enum(["Primi", "NVD", "LSCS", "Instrumental", "unknown"]).default("unknown"),
  priorComplications: z.array(z.string()).default([]),
  pastPregnancyLoss: z.enum(["0", "1", "2+", "stillbirth", "unknown"]).default("unknown"),
  pastBirthWeight: z.enum(["normal", "low", "high", "na", "unknown"]).default("unknown"),
  interpregnancyInterval: z.enum(["<18m", "18m-5y", ">5y", "na", "unknown"]).default("unknown"),
  familyComplications: z.array(z.string()).default([]),
  chronicConditions: z.array(z.string()).default([]),
  doctorNotes: z.string().optional().default(""),
  heightCm: z.number().min(120).max(200).optional(),
  bookingWeightKg: z.number().min(30).max(200).optional(),
  previousCaesareans: z.enum(["0", "1", "2+", "unknown"]).default("unknown"),
  multiplePregnancy: z.enum(["single", "twins", "triplets+", "unknown"]).default("unknown"),
  hivStatus: z.enum(["unknown", "negative", "positive"]).default("unknown"),
  syphilisStatus: z.enum(["unknown", "negative", "positive"]).default("unknown"),
  hepBStatus: z.enum(["unknown", "negative", "positive"]).default("unknown"),
});

/**
 * Builds the questionnaire from the q_* form fields shared by the registration form and the edit
 * modal. Returns null when the form carries no questionnaire; otherwise the zod result, so callers
 * can reject out-of-range input instead of silently dropping it.
 */
export function parseQuestionnaireForm(raw: Record<string, FormDataEntryValue>) {
  if (!raw.q_previousDeliveryMode) return null;
  const list = (v: FormDataEntryValue | undefined) => {
    try {
      return v ? JSON.parse(String(v)) : undefined;
    } catch {
      return null; // malformed: let zod reject it
    }
  };
  const num = (v: FormDataEntryValue | undefined) => (v === undefined || v === "" ? undefined : Number(v));
  return obstetricQuestionnaireSchema.safeParse({
    previousDeliveryMode: raw.q_previousDeliveryMode,
    priorComplications: list(raw.q_priorComplications),
    pastPregnancyLoss: raw.q_pastPregnancyLoss,
    pastBirthWeight: raw.q_pastBirthWeight,
    interpregnancyInterval: raw.q_interpregnancyInterval,
    familyComplications: list(raw.q_familyComplications),
    chronicConditions: list(raw.q_chronicConditions),
    doctorNotes: raw.q_doctorNotes ? String(raw.q_doctorNotes) : "",
    heightCm: num(raw.q_heightCm),
    bookingWeightKg: num(raw.q_bookingWeightKg),
    previousCaesareans: raw.q_previousCaesareans,
    multiplePregnancy: raw.q_multiplePregnancy,
    hivStatus: raw.q_hivStatus,
    syphilisStatus: raw.q_syphilisStatus,
    hepBStatus: raw.q_hepBStatus,
  });
}

/**
 * Converts questionnaire responses into structured PastObstetricHistory & FamilyPregnancyHistory
 * for the 1-Page Obstetric Dossier.
 */
export function questionnaireToObstetricReport(
  q: ObstetricQuestionnaireData,
  gravida: number | null = null,
  para: number | null = null
): { pastHistory: PastObstetricHistory; familyHistory: FamilyPregnancyHistory; derivedRiskFlags: string[] } {
  const deliveryModeMap: Record<string, "NVD" | "LSCS" | "Assisted (Forceps/Vacuum)" | "None (Primi)"> = {
    Primi: "None (Primi)",
    NVD: "NVD",
    LSCS: "LSCS",
    Instrumental: "Assisted (Forceps/Vacuum)",
  };

  const prior = q.priorComplications ?? [];
  const family = q.familyComplications ?? [];
  const chronic = q.chronicConditions ?? [];

  const hasPreeclampsia = prior.includes("preeclampsia");
  const hasGDM = prior.includes("gdm");
  const hasPPH = prior.includes("pph");
  const hasPreterm = prior.includes("preterm");

  const miscarriages = q.pastPregnancyLoss === "1" ? 1 : q.pastPregnancyLoss === "2+" ? "2+" as const : q.pastPregnancyLoss === "0" ? 0 : null;
  const stillbirths = q.pastPregnancyLoss === "stillbirth" ? 1 : q.pastPregnancyLoss === "0" ? 0 : null;

  const derivedRiskFlags: string[] = [];
  if (q.previousDeliveryMode === "LSCS" || q.previousCaesareans === "1" || q.previousCaesareans === "2+") derivedRiskFlags.push("Previous LSCS (Scar Monitoring)");
  if (hasPreeclampsia) derivedRiskFlags.push("Prior Preeclampsia / Toxemia");
  if (hasGDM) derivedRiskFlags.push("Prior Gestational Diabetes (GDM)");
  if (hasPPH) derivedRiskFlags.push("Prior Postpartum Hemorrhage (PPH Alert)");
  if (hasPreterm) derivedRiskFlags.push("Prior Preterm Delivery");
  if (miscarriages === "2+") derivedRiskFlags.push("Bad Obstetric History (Recurrent Pregnancy Loss)");
  if (stillbirths === 1) derivedRiskFlags.push("Prior Intrauterine Fetal Demise (IUFD / Stillbirth)");
  if (q.pastBirthWeight === "low") derivedRiskFlags.push("History of Low Birth Weight / FGR");
  if (q.interpregnancyInterval === "<18m" && q.previousDeliveryMode === "LSCS") {
    derivedRiskFlags.push("Short Interpregnancy Interval (<18m) post-LSCS");
  }
  if (chronic.includes("hypertension")) derivedRiskFlags.push("Chronic Pre-existing Hypertension");
  if (chronic.includes("thyroid")) derivedRiskFlags.push("Maternal Thyroid Disorder");
  if (chronic.includes("cardiac")) derivedRiskFlags.push("Heart Disease in Pregnancy (High Risk)");
  if (q.previousCaesareans === "2+") derivedRiskFlags.push("Two or more previous caesareans");
  if (q.multiplePregnancy === "twins" || q.multiplePregnancy === "triplets+") derivedRiskFlags.push("Multiple pregnancy (this pregnancy)");
  const positives = (
    [["HIV", q.hivStatus], ["Syphilis", q.syphilisStatus], ["Hepatitis B", q.hepBStatus]] as const
  ).filter(([, status]) => status === "positive").map(([name]) => name);
  if (positives.length) derivedRiskFlags.push(`Screening positive: ${positives.join(", ")}`);

  let pastNotes = `G${gravida ?? "Not recorded"} P${para ?? "Not recorded"}. Previous delivery: ${deliveryModeMap[q.previousDeliveryMode] ?? "Not recorded"}.`;

  if (prior.length > 0 && !prior.includes("none")) {
    pastNotes += ` Prior complications noted: ${prior.join(", ").toUpperCase()}.`;
  }
  const intake = [
    q.heightCm ? `Height ${q.heightCm} cm` : "",
    q.bookingWeightKg ? `booking weight ${q.bookingWeightKg} kg` : "",
    (q.previousCaesareans === "1" || q.previousCaesareans === "2+") ? `previous caesareans: ${q.previousCaesareans}` : "",
    (q.multiplePregnancy === "twins" || q.multiplePregnancy === "triplets+") ? `this pregnancy: ${q.multiplePregnancy}` : "",
    positives.length ? `positive: ${positives.join(", ")}` : "",
  ].filter(Boolean);
  if (intake.length) pastNotes += ` Intake: ${intake.join("; ")}.`;
  if (q.doctorNotes?.trim()) {
    pastNotes += ` Clinician Note: ${q.doctorNotes.trim()}`;
  }

  const pastHistory: PastObstetricHistory = {
    previousDeliveryMode: deliveryModeMap[q.previousDeliveryMode] ?? null,
    pastPreEclampsia: hasPreeclampsia ? true : prior.includes("none") ? false : null,
    pastGDM: hasGDM ? true : prior.includes("none") ? false : null,
    pastPPH: hasPPH ? true : prior.includes("none") ? false : null,
    pastMiscarriages: miscarriages,
    pastStillbirths: stillbirths,
    pastLowBirthWeight: q.pastBirthWeight === "low" ? true : ["normal", "high"].includes(q.pastBirthWeight) ? false : null,
    interPregnancyMonths: null,
    interPregnancyInterval: q.interpregnancyInterval === "unknown" ? null : q.interpregnancyInterval,
    notes: pastNotes,
  };

  const familyHistory: FamilyPregnancyHistory = {
    familyPreEclampsia: family.includes("preeclampsia") ? true : family.includes("none") ? false : null,
    familyDiabetes: family.includes("diabetes") ? true : family.includes("none") ? false : null,
    familyTwins: family.includes("twins") ? true : family.includes("none") ? false : null,
    familyGeneticAnomalies: family.includes("genetic") ? true : null,
    familyHypertension: family.includes("hypertension") ? true : null,
    notes:
      family.length === 0 ? "Not recorded" : family.includes("none")
        ? "No family complications reported in questionnaire."
        : `Reported familial factors: ${family.map((c) => c.toUpperCase()).join(", ")}.`,
  };

  return { pastHistory, familyHistory, derivedRiskFlags };
}
