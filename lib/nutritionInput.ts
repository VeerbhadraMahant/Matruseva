/** Never convert missing or invalid clinical measurements into a patient value. */
export function nutritionInput(hb: number | null | undefined, trimester: 1 | 2 | 3 | null | undefined) {
  const hemoglobin = typeof hb === "number" && Number.isFinite(hb) && hb > 0 ? hb : null;
  const stage = trimester === 1 || trimester === 2 || trimester === 3 ? trimester : null;
  return { hb: hemoglobin, trimester: stage, missingHemoglobin: hemoglobin === null, missingTrimester: stage === null };
}
