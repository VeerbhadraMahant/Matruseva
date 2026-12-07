import { describe, expect, it } from "vitest";
import { fetchAllPages } from "./fetchAllPages";

const fake = (total: number) => async (from: number, to: number) => ({
  data: Array.from({ length: Math.max(0, Math.min(to + 1, total) - from) }, (_, i) => from + i),
  error: null,
});

describe("fetchAllPages", () => {
  it("collects every page until a short one", async () => {
    expect(await fetchAllPages(fake(25), 10)).toHaveLength(25);
  });

  it("handles an exact multiple of the page size", async () => {
    expect(await fetchAllPages(fake(20), 10)).toHaveLength(20);
  });

  it("throws on a query error", async () => {
    await expect(fetchAllPages(async () => ({ data: null, error: { message: "boom" } }))).rejects.toThrow("boom");
  });
});
