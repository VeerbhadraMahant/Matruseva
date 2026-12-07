import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordPostnatalVisit } from "./postnatal-actions";

const mocks = vi.hoisted(() => ({
  client: vi.fn(),
  invalidate: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({
  getCurrentUser: async () => ({ userId: "second-reviewer", clinicId: "synthetic-clinic" }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.client }));
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key }) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.invalidate }));

const patientId = "cb4b2c70-89e0-4975-9f22-8a507c9ae34c";
const timestamp = "2026-12-01T00:00:00.000Z";

describe("postnatal visit writes", () => {
  const update = vi.fn();
  const versionFilter = vi.fn();
  const completionFilter = vi.fn();
  const saveResult = vi.fn();
  let completedAt: string | null;

  beforeEach(() => {
    vi.clearAllMocks();
    completedAt = null;
    mocks.client.mockResolvedValue({
      from(table: string) {
        if (table === "newborns") {
          return { select: () => ({ eq: async () => ({ data: [{ id: "baby-1" }], error: null }) }) };
        }
        const read = {
          eq: () => read,
          maybeSingle: async () => ({
            data: { due_from: "2026-12-01", completed_at: completedAt, updated_at: timestamp },
            error: null,
          }),
        };
        const write = {
          eq: (column: string, value: string) => {
            if (column === "updated_at") versionFilter(value);
            return write;
          },
          is: (column: string, value: null) => {
            completionFilter(column, value);
            return write;
          },
          select: () => ({ maybeSingle: saveResult }),
        };
        update.mockReturnValue(write);
        return { select: () => read, update };
      },
    });
  });

  it("reports a conflict if another reviewer completes the visit first", async () => {
    saveResult.mockResolvedValue({ data: null, error: null });
    const result = await recordPostnatalVisit(patientId, "PNC_D3", { mother: {}, babies: {} });
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ completed_by: "second-reviewer" }));
    expect(completionFilter).toHaveBeenCalledWith("completed_at", null);
    expect(versionFilter).toHaveBeenCalledWith(timestamp);
    expect(result.error).toBe("postnatal.error.visitChanged");
    expect(mocks.invalidate).not.toHaveBeenCalled();
  });

  it("updates an already completed visit without replacing its first completion details", async () => {
    completedAt = timestamp;
    saveResult.mockResolvedValue({ data: { id: "visit" }, error: null });
    const result = await recordPostnatalVisit(patientId, "PNC_D3", { mother: {}, babies: {}, notes: "Updated notes" });
    const payload = update.mock.calls[0][0];
    expect(payload.notes).toBe("Updated notes");
    expect(payload).not.toHaveProperty("completed_at");
    expect(payload).not.toHaveProperty("completed_by");
    expect(versionFilter).toHaveBeenCalledWith(timestamp);
    expect(result.error).toBeNull();
  });
});
