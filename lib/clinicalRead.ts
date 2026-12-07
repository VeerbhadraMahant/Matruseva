export const CLINICAL_UNAVAILABLE = "Unable to load clinical data — risk status unavailable. Retry.";
export function clinicalReadUnavailable(responses: readonly { error?: unknown }[], risk: unknown): boolean {
  return responses.some(r => r.error != null) || (risk !== "on_track" && risk !== "at_risk" && risk !== "lost");
}
