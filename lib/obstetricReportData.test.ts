import { describe, expect, it } from "vitest";
import { getPatientObstetricData } from "./obstetricReportData";
import { DEFAULT_OBSTETRIC_QUESTIONNAIRE } from "./obstetricQuestionnaire";

describe("getPatientObstetricData", () => {
  it("gives a live patient without a questionnaire no scans, labs or invented history", () => {
    const r = getPatientObstetricData("live-1", "Real Patient", 2, 1, false, null);
    expect(r.scans).toEqual([]);
    expect(r.pastHistory.previousDeliveryMode).toBe("—");
    expect(r.pastHistory.notes).toBe("");
    expect(r.pastHistory.lastChildBirthYear).toBeUndefined();
  });

  it("gives a live patient with a questionnaire history but still no scans", () => {
    const r = getPatientObstetricData("live-2", "Real Patient", 1, 0, false, DEFAULT_OBSTETRIC_QUESTIONNAIRE);
    expect(r.scans).toEqual([]);
    expect(r.pastHistory.previousDeliveryMode).toBe("None (Primi)");
  });

  it("keeps sample scans in demo mode", () => {
    expect(getPatientObstetricData("demo-x", "Demo", 1, 0, false, null, true).scans.length).toBeGreaterThan(0);
  });
});
