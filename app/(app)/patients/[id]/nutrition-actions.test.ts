import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateNutritionDraft, saveNutritionPlan } from "./nutrition-actions";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  client: vi.fn(),
  generate: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.session }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.client }));
vi.mock("@/lib/localAI", () => ({ localGenerate: mocks.generate }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const patientId = "ca209dbd-5885-45e9-9483-62491cdc2459";
const input = { hb: null, trimester: null, preferences: "", restrictions: "", language: "en" };
const doctor = { role: "doctor", isDemo: false, clinicId: "synthetic-clinic", userId: "synthetic-doctor" };

describe("nutrition server actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.session.mockResolvedValue(doctor);
    mocks.client.mockResolvedValue({
      from(table: string) {
        const query = {
          select: () => query, eq: () => query, order: () => query, limit: () => query,
          single: async () => ({ data: { lmp: null }, error: null }),
          maybeSingle: async () => ({ data: null, error: table === "visits" ? null : Error("unexpected query") }),
        };
        return query;
      },
    });
  });

  it("returns a general draft for a real empty clinical record without calling the model", async () => {
    const result = await generateNutritionDraft(patientId, input);
    expect(result).toMatchObject({ source: "general", plan: expect.stringContaining("hemoglobin not provided") });
    expect(result).toMatchObject({ plan: expect.stringContaining("Trimester not recorded") });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("rejects a client-supplied hemoglobin when the clinical record has no value", async () => {
    const result = await generateNutritionDraft(patientId, { ...input, hb: 10.5 });
    expect(result).toMatchObject({ error: expect.stringContaining("Clinical measurements changed") });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("uses the general draft when the local model only returns a title", async () => {
    mocks.session.mockResolvedValue({ ...doctor, isDemo: true });
    mocks.generate.mockImplementation(async (schema) => schema.parse({ plan: "Nutrition Plan for Third Trimester" }));
    const result = await generateNutritionDraft(patientId, { ...input, hb: 10.5, trimester: 2 });
    expect(result).toMatchObject({ source: "general", plan: expect.stringContaining("General educational draft") });
  });

  it("keeps the local source when the model returns a substantive draft", async () => {
    const draft = {
      meals: "Consider a varied plate of vegetables, grains, and suitable sources of protein.",
      preferences: "Review the patient's usual meals and available foods.",
      restrictions: "Confirm allergies and dietary restrictions with the treating clinician.",
    };
    mocks.session.mockResolvedValue({ ...doctor, isDemo: true });
    mocks.generate.mockImplementation(async (schema) => schema.parse(draft));
    const result = await generateNutritionDraft(patientId, { ...input, hb: 10.5, trimester: 2 });
    expect(result).toEqual({ source: "local_ai", plan: `- ${draft.meals}\n- ${draft.preferences}\n- ${draft.restrictions}` });
  });

  it("requires confirmation even from a signed-in doctor", async () => {
    const result = await saveNutritionPlan(patientId, input, "Synthetic plan", "manual", false);
    expect(result.error).toContain("explicit clinical confirmation");
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("prevents staff from confirming a plan", async () => {
    mocks.session.mockResolvedValue({ ...doctor, role: "staff" });
    const result = await saveNutritionPlan(patientId, input, "Synthetic plan", "manual", true);
    expect(result.error).toContain("Live doctor session");
    expect(mocks.client).not.toHaveBeenCalled();
  });
});
