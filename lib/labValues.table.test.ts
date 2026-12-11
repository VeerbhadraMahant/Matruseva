import { describe, expect, it } from "vitest";
import { extractLabValues } from "./labValues";

const by = (text: string, key: string) => extractLabValues(text).find((v) => v.key === key);

describe("extractLabValues table and bracket layouts", () => {
  it("reads pipe-separated rows without taking the reference range", () => {
    expect(by("Hemoglobin | 10.5 | g/dL | 12 - 15 |", "hb")?.display).toBe("10.5 g/dL");
    expect(extractLabValues("FBS | 88 | mg/dL | 70-100").length).toBeGreaterThan(0);
  });

  it("skips a bracketed label such as (Hb)", () => {
    expect(by("Hemoglobin (Hb) 10.5 g/dL", "hb")?.display).toBe("10.5 g/dL");
  });
});
