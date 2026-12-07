import { describe, it, expect } from "vitest";
import { questionnaireToObstetricReport, type ObstetricQuestionnaireData } from "./obstetricQuestionnaire";

describe("questionnaireToObstetricReport edge answers", () => {
  const base: ObstetricQuestionnaireData = {
    previousDeliveryMode: "NVD",
    priorComplications: ["none"],
    pastPregnancyLoss: "0",
    pastBirthWeight: "na",
    interpregnancyInterval: "na",
    familyComplications: ["anemia"],
    chronicConditions: ["none"],
  };

  it("maps interpregnancy interval na to null, not 60 months", () => {
    expect(questionnaireToObstetricReport(base, 1, 0).pastHistory.interPregnancyMonths).toBeNull();
    expect(questionnaireToObstetricReport({ ...base, interpregnancyInterval: ">5y" }, 2, 1).pastHistory.interPregnancyMonths).toBe(60);
  });

  it("does not flag family anaemia as a genetic anomaly", () => {
    expect(questionnaireToObstetricReport(base, 2, 1).familyHistory.familyGeneticAnomalies).toBe(false);
    expect(questionnaireToObstetricReport({ ...base, familyComplications: ["genetic"] }, 2, 1).familyHistory.familyGeneticAnomalies).toBe(true);
  });
});
