import { describe, it, expect } from "vitest";
import { generateCounseling, type CounselingPatientData } from "./voiceCounselor";

describe("voiceCounselor with missing values", () => {
  const bare: CounselingPatientData = { patientId: "p-2", patientName: "Asha Jadhav", gaWeeks: null, hb: null, bpSys: null, bpDia: null };

  it.each(["hi", "mr", "gu", "en"] as const)("%s: invents no week, Hb or BP and gives no anaemia or BP advice", (lang) => {
    const c = generateCounseling(bare, lang);
    const all = `${c.speechText}\n${c.whatsappMessage}\n${c.sections.map((s) => s.content).join("\n")}`;
    expect(all).not.toMatch(/10\.5|g\/dL|mmHg|120\/80|\b24\b/);
    expect(all).not.toMatch(/BP:|Hb:|null/);
  });

  it("keeps recorded values when present", () => {
    const c = generateCounseling({ ...bare, gaWeeks: 30, hb: 12, bpSys: 118, bpDia: 76 }, "en");
    expect(c.whatsappMessage).toContain("BP: 118/76 mmHg · Hb: 12 g/dL");
    expect(c.whatsappMessage).toContain("30 Weeks");
  });
});
