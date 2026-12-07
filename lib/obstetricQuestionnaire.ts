/**
 * Patient Obstetric Questionnaire Schema & Helper Utilities
 * Standardized for Indian Antenatal Care (FOGSI / PMSMA protocols).
 */

import { z } from "zod";
import type { PastObstetricHistory, FamilyPregnancyHistory } from "./obstetricReportData";

export interface ObstetricQuestionnaireData {
  previousDeliveryMode: "Primi" | "NVD" | "LSCS" | "Instrumental";
  priorComplications: string[]; // ["preeclampsia", "gdm", "pph", "preterm", "none"]
  pastPregnancyLoss: "0" | "1" | "2+" | "stillbirth";
  pastBirthWeight: "normal" | "low" | "high" | "na";
  interpregnancyInterval: "<18m" | "18m-5y" | ">5y" | "na";
  familyComplications: string[]; // ["preeclampsia", "diabetes", "twins", "anemia", "none"]
  chronicConditions: string[]; // ["hypertension", "thyroid", "cardiac", "asthma_epilepsy", "none"]
  doctorNotes?: string;
  // MoHFW high-risk intake fields. Optional: questionnaires saved before they existed lack them.
  heightCm?: number;
  bookingWeightKg?: number;
  previousCaesareans?: "0" | "1" | "2+";
  multiplePregnancy?: "single" | "twins" | "triplets+";
  hivStatus?: ScreeningStatus;
  syphilisStatus?: ScreeningStatus;
  hepBStatus?: ScreeningStatus;
}

export type ScreeningStatus = "unknown" | "negative" | "positive";

export const DEFAULT_OBSTETRIC_QUESTIONNAIRE: ObstetricQuestionnaireData = {
  previousDeliveryMode: "Primi",
  priorComplications: ["none"],
  pastPregnancyLoss: "0",
  pastBirthWeight: "na",
  interpregnancyInterval: "na",
  familyComplications: ["none"],
  chronicConditions: ["none"],
  doctorNotes: "",
  previousCaesareans: "0",
  multiplePregnancy: "single",
  hivStatus: "unknown",
  syphilisStatus: "unknown",
  hepBStatus: "unknown",
};

export const obstetricQuestionnaireSchema = z.object({
  previousDeliveryMode: z.enum(["Primi", "NVD", "LSCS", "Instrumental"]).default("Primi"),
  priorComplications: z.array(z.string()).default([]),
  pastPregnancyLoss: z.enum(["0", "1", "2+", "stillbirth"]).default("0"),
  pastBirthWeight: z.enum(["normal", "low", "high", "na"]).default("na"),
  interpregnancyInterval: z.enum(["<18m", "18m-5y", ">5y", "na"]).default("na"),
  familyComplications: z.array(z.string()).default([]),
  chronicConditions: z.array(z.string()).default([]),
  doctorNotes: z.string().optional().default(""),
  heightCm: z.number().min(120).max(200).optional(),
  bookingWeightKg: z.number().min(30).max(200).optional(),
  previousCaesareans: z.enum(["0", "1", "2+"]).default("0"),
  multiplePregnancy: z.enum(["single", "twins", "triplets+"]).default("single"),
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
  gravida: number = 1,
  para: number = 0
): { pastHistory: PastObstetricHistory; familyHistory: FamilyPregnancyHistory; derivedRiskFlags: string[] } {
  const isPrimi = q.previousDeliveryMode === "Primi" || (gravida <= 1 && para === 0);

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

  const miscarriages = q.pastPregnancyLoss === "1" ? 1 : q.pastPregnancyLoss === "2+" ? 2 : 0;
  const stillbirths = q.pastPregnancyLoss === "stillbirth" ? 1 : 0;

  const derivedRiskFlags: string[] = [];
  if (q.previousDeliveryMode === "LSCS") derivedRiskFlags.push("Previous LSCS (Scar Monitoring)");
  if (hasPreeclampsia) derivedRiskFlags.push("Prior Preeclampsia / Toxemia");
  if (hasGDM) derivedRiskFlags.push("Prior Gestational Diabetes (GDM)");
  if (hasPPH) derivedRiskFlags.push("Prior Postpartum Hemorrhage (PPH Alert)");
  if (hasPreterm) derivedRiskFlags.push("Prior Preterm Delivery");
  if (miscarriages >= 2) derivedRiskFlags.push("Bad Obstetric History (Recurrent Pregnancy Loss)");
  if (stillbirths > 0) derivedRiskFlags.push("Prior Intrauterine Fetal Demise (IUFD / Stillbirth)");
  if (q.pastBirthWeight === "low") derivedRiskFlags.push("History of Low Birth Weight / FGR");
  if (q.interpregnancyInterval === "<18m" && q.previousDeliveryMode === "LSCS") {
    derivedRiskFlags.push("Short Interpregnancy Interval (<18m) post-LSCS");
  }
  if (chronic.includes("hypertension")) derivedRiskFlags.push("Chronic Pre-existing Hypertension");
  if (chronic.includes("thyroid")) derivedRiskFlags.push("Maternal Thyroid Disorder");
  if (chronic.includes("cardiac")) derivedRiskFlags.push("Heart Disease in Pregnancy (High Risk)");
  if (q.previousCaesareans === "2+") derivedRiskFlags.push("Two or more previous caesareans");
  if (q.multiplePregnancy && q.multiplePregnancy !== "single") derivedRiskFlags.push("Multiple pregnancy (this pregnancy)");
  const positives = (
    [["HIV", q.hivStatus], ["Syphilis", q.syphilisStatus], ["Hepatitis B", q.hepBStatus]] as const
  ).filter(([, status]) => status === "positive").map(([name]) => name);
  if (positives.length) derivedRiskFlags.push(`Screening positive: ${positives.join(", ")}`);

  let pastNotes = isPrimi
    ? "Primigravida. No past obstetric interventions or surgical scars on the uterus."
    : `Multigravida (G${gravida}P${para}). Previous delivery: ${q.previousDeliveryMode}.`;

  if (prior.length > 0 && !prior.includes("none")) {
    pastNotes += ` Prior complications noted: ${prior.join(", ").toUpperCase()}.`;
  }
  const intake = [
    q.heightCm ? `Height ${q.heightCm} cm` : "",
    q.bookingWeightKg ? `booking weight ${q.bookingWeightKg} kg` : "",
    q.previousCaesareans && q.previousCaesareans !== "0" ? `previous caesareans: ${q.previousCaesareans}` : "",
    q.multiplePregnancy && q.multiplePregnancy !== "single" ? `this pregnancy: ${q.multiplePregnancy}` : "",
    positives.length ? `positive: ${positives.join(", ")}` : "",
  ].filter(Boolean);
  if (intake.length) pastNotes += ` Intake: ${intake.join("; ")}.`;
  if (q.doctorNotes?.trim()) {
    pastNotes += ` Clinician Note: ${q.doctorNotes.trim()}`;
  }

  const pastHistory: PastObstetricHistory = {
    previousDeliveryMode: deliveryModeMap[q.previousDeliveryMode] || "None (Primi)",
    pastPreEclampsia: hasPreeclampsia,
    pastGDM: hasGDM,
    pastPPH: hasPPH,
    pastMiscarriages: miscarriages,
    pastStillbirths: stillbirths,
    pastLowBirthWeight: q.pastBirthWeight === "low",
    interPregnancyMonths: q.interpregnancyInterval === "<18m" ? 12 : q.interpregnancyInterval === "18m-5y" ? 36 : q.interpregnancyInterval === ">5y" ? 60 : null,
    notes: pastNotes,
  };

  const familyHistory: FamilyPregnancyHistory = {
    familyPreEclampsia: family.includes("preeclampsia"),
    familyDiabetes: family.includes("diabetes"),
    familyTwins: family.includes("twins"),
    familyGeneticAnomalies: family.includes("genetic"),
    familyHypertension: family.includes("hypertension") || family.includes("preeclampsia"),
    notes:
      family.length === 0 || family.includes("none")
        ? "No reported first-degree family history of severe preeclampsia, eclampsia, early onset diabetes, or recurrent pregnancy loss."
        : `Reported familial risk factors: ${family.map((c) => c.toUpperCase()).join(", ")}. Closer surveillance advised.`,
  };

  return { pastHistory, familyHistory, derivedRiskFlags };
}
