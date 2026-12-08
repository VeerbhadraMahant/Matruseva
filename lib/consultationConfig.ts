import "server-only";
import { isDemoModeEnabled } from "@/lib/demo";
import { localLlmUrl, loopbackUrl } from "@/lib/localAI";

export function isConsultationRecordingEnabled(): boolean {
  const speechUrl = process.env.LOCAL_STT_URL;
  if (process.env.ENABLE_CONSULTATION_RECORDING !== "1"
    || !isDemoModeEnabled()
    || process.env.MATRUSEVA_MARKET_PREVIEW === "1"
    || !speechUrl
    || (process.env.CONSULT_JOB_SECRET?.length ?? 0) < 32) return false;

  try {
    loopbackUrl(speechUrl);
    localLlmUrl();
    return true;
  } catch {
    return false;
  }
}
