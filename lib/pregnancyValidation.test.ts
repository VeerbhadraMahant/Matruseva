import { describe, expect, it } from "vitest";
import { invalidVisitDateFields, lmpField, lmpTooOld } from "./pregnancy";

const t = ((key: string) => key) as Parameters<typeof lmpField>[0];
const today = "2026-12-07";
const msg = (v: string) => {
  const r = lmpField(t, today).safeParse(v);
  return r.success ? null : r.error.issues[0].message;
};

describe("lmpField", () => {
  it("accepts today and a recent LMP", () => {
    expect(msg("2026-12-07")).toBeNull();
    expect(msg("2026-06-01")).toBeNull();
  });
  it("rejects a future LMP", () => {
    expect(msg("2026-12-08")).toBe("patients.error.lmpFuture");
  });
  it("rejects an LMP older than 44 weeks, accepts the last allowed day", () => {
    expect(msg("2025-12-07")).toBe("patients.new.lmpTooOld");
    // 44w6d old = 314 days before today
    expect(msg("2026-01-27")).toBeNull();
    expect(msg("2026-01-26")).toBe("patients.new.lmpTooOld");
  });
  it("skipTooOld lets an old LMP through but still rejects a future one", () => {
    const r = (v: string) => lmpField(t, today, true).safeParse(v).success;
    expect(r("2025-01-01")).toBe(true);
    expect(r("2026-12-08")).toBe(false);
    expect(lmpTooOld("2025-01-01", today)).toBe(true);
    expect(lmpTooOld("2026-01-27", today)).toBe(false);
  });
  it("rejects a malformed date", () => {
    expect(msg("not-a-date")).toBe("patients.error.lmpInvalid");
  });
});

describe("invalidVisitDateFields", () => {
  it("accepts a past visit with a later next visit, and defaults a blank visit to today", () => {
    expect(invalidVisitDateFields({ visitDate: "2026-12-01", nextVisitDate: "2026-12-20" }, today)).toEqual([]);
    expect(invalidVisitDateFields({ visitDate: "", nextVisitDate: "" }, today)).toEqual([]);
  });
  it("rejects a future visit date", () => {
    expect(invalidVisitDateFields({ visitDate: "2026-12-08" }, today)).toEqual(["visitDate"]);
  });
  it("rejects a next visit before the visit", () => {
    expect(invalidVisitDateFields({ visitDate: "2026-12-05", nextVisitDate: "2026-12-04" }, today)).toEqual(["nextVisitDate"]);
    expect(invalidVisitDateFields({ nextVisitDate: "2026-12-06" }, today)).toEqual(["nextVisitDate"]);
  });
});
