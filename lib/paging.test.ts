import { describe, expect, it } from "vitest";
import { PAGE_SIZE, nextLimit, readAllPages, remainingCount } from "./paging";

describe("paging", () => {
  it("advances by a page and clamps to total", () => {
    expect(nextLimit(PAGE_SIZE, 200)).toBe(100);
    expect(nextLimit(100, 120)).toBe(120);
    expect(nextLimit(0, 0)).toBe(0);
  });
  it("counts remaining items", () => {
    expect(remainingCount(120, 50)).toBe(70);
    expect(remainingCount(30, 50)).toBe(0);
  });
});

describe("readAllPages", () => {
  it("continues when the database returns less than the requested page size", async () => {
    const cursors: (string | null)[] = [];
    const keys = ["a", "b", "c"];
    const result = await readAllPages(async (after) => {
      cursors.push(after);
      const start = after === null ? 0 : keys.indexOf(after) + 1;
      return { data: keys.slice(start, start + 2), error: null };
    }, (row) => row);
    expect(result).toEqual(keys);
    expect(cursors).toEqual([null, "b", "c"]);
  });

  it("propagates a later page error without returning an incomplete worklist", async () => {
    const failure = new Error("database unavailable");
    await expect(readAllPages(async (after) => after === null
      ? { data: ["a"], error: null }
      : { data: null, error: failure }, (row) => row)).rejects.toBe(failure);
  });
});
