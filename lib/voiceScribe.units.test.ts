import { describe, expect, it } from "vitest";
import { normalizeTranscript, parseVoiceToVitals } from "./voiceScribe";

describe("spoken numbers with a units digit", () => {
  it.each([
    ["fhr one sixty eight", "fhr 168"],
    ["fhr one hundred fifty eight", "fhr 158"],
    ["bp one twenty five over eighty", "bp 125 over 80"],
    ["one twenty", "120"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizeTranscript(input)).toBe(expected);
  });

  it("parses the phrases into vitals", () => {
    expect(parseVoiceToVitals("fhr one sixty eight").fhr).toBe(168);
    expect(parseVoiceToVitals("fhr one hundred fifty eight").fhr).toBe(158);
    const bp = parseVoiceToVitals("bp one twenty five over eighty");
    expect([bp.bpSys, bp.bpDia]).toEqual([125, 80]);
  });
});
