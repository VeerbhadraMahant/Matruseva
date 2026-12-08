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

  it("never converts the interpregnancy interval to an invented month count", () => {
    expect(questionnaireToObstetricReport(base, 1, 0).pastHistory.interPregnancyMonths).toBeNull();
    expect(questionnaireToObstetricReport({ ...base, interpregnancyInterval: ">5y" }, 2, 1).pastHistory.interPregnancyMonths).toBeNull();
    expect(questionnaireToObstetricReport({ ...base, interpregnancyInterval: ">5y" }, 2, 1).pastHistory.interPregnancyInterval).toBe(">5y");
  });

  it("does not flag family anaemia as a genetic anomaly", () => {
    expect(questionnaireToObstetricReport(base, 2, 1).familyHistory.familyGeneticAnomalies).not.toBe(true);
    expect(questionnaireToObstetricReport({ ...base, familyComplications: ["genetic"] }, 2, 1).familyHistory.familyGeneticAnomalies).toBe(true);
  });
});
