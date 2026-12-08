import { describe, expect, it } from "vitest";
import { getPatientObstetricData, DEMO_OBSTETRIC_RECORDS } from "./obstetricReportData";
import { nutritionInput } from "./nutritionInput";
import { clinicalReadUnavailable, CLINICAL_UNAVAILABLE } from "./clinicalRead";
import { translate } from "./i18n/translate";
import { generateCounseling, COUNSELING_LANGUAGES } from "./voiceCounselor";
import { obstetricQuestionnaireSchema, questionnaireToObstetricReport } from "./obstetricQuestionnaire";

describe("P0 clinical safety", () => {
  it("never fabricates history, sonography or labs for an empty live record, even with a demo fixture ID", () => {
    for (const id of ["new-real-patient", ...Object.keys(DEMO_OBSTETRIC_RECORDS)]) {
      expect(getPatientObstetricData(id, false)).toEqual({ pastHistory: null, familyHistory: null, scans: [] });
      expect(getPatientObstetricData(id)).toEqual({ pastHistory: null, familyHistory: null, scans: [] });
    }
    const demoId = Object.keys(DEMO_OBSTETRIC_RECORDS)[0]!;
    expect(getPatientObstetricData(demoId, true).scans.length).toBeGreaterThan(0);
    expect(getPatientObstetricData("unknown-demo-id", true).scans).toEqual([]);
  });

  it("preserves unknown questionnaire answers instead of recording negative history", () => {
    const q = obstetricQuestionnaireSchema.parse({});
    expect(q).toMatchObject({ previousDeliveryMode: "unknown", priorComplications: [], pastPregnancyLoss: "unknown", pastBirthWeight: "unknown", interpregnancyInterval: "unknown", familyComplications: [], previousCaesareans: "unknown", multiplePregnancy: "unknown" });
    const data = questionnaireToObstetricReport(q);
    expect(data.pastHistory).toMatchObject({ previousDeliveryMode: null, pastPreEclampsia: null, pastMiscarriages: null, pastStillbirths: null, interPregnancyMonths: null, interPregnancyInterval: null });
    expect(data.familyHistory.notes).toBe("Not recorded");
    expect(data.derivedRiskFlags).toEqual([]);
  });

  it("preserves missing Hb and trimester and blocks invented measurements in every counseling language", () => {
    for (const value of [null, undefined, NaN, 0, -1]) {
      expect(nutritionInput(value, 2)).toEqual({ hb: null, trimester: 2, missingHemoglobin: true, missingTrimester: false });
    }
    expect(nutritionInput(10.5, 2)).toMatchObject({ hb: 10.5, missingHemoglobin: false }); // actual entered value remains valid
    expect(nutritionInput(11, null)).toMatchObject({ trimester: null, missingTrimester: true });
    for (const { code } of COUNSELING_LANGUAGES) {
      const result = generateCounseling({ patientId: "real", patientName: "Test", gaWeeks: 20, bpSys: 120, bpDia: 80, hb: null }, code);
      expect(result.speechText).not.toContain("10.5");
      expect(result.whatsappMessage).not.toContain("10.5");
      expect(result.sections).toHaveLength(1);
    }
  });

  it("fails closed for any failed clinical query, even when the risk row says on track", () => {
    for (const risk of ["on_track", "at_risk", "lost"]) {
      for (let failed = 0; failed < 6; failed++) {
        const reads = Array.from({ length: 6 }, (_, i) => ({ error: i === failed ? { message: "simulated DB failure" } : null }));
        expect(clinicalReadUnavailable(reads, risk)).toBe(true);
      }
    }
    for (const risk of [null, undefined, "normal", "low", "", {}]) expect(clinicalReadUnavailable([{ error: null }], risk)).toBe(true);
    expect(clinicalReadUnavailable([{ error: null }], "on_track")).toBe(false);
    expect(CLINICAL_UNAVAILABLE).toContain("risk status unavailable");
    expect(translate("en", "clinical.unavailable")).toBe(CLINICAL_UNAVAILABLE);
  });
});
