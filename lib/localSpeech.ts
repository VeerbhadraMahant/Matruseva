import "server-only";
import { z } from "zod";
import { loopbackUrl } from "./localAI";
export type SttLang = "hi-IN" | "mr-IN" | "en-IN";
export const STT_LANGS: readonly SttLang[] = ["hi-IN", "mr-IN", "en-IN"];
export const MAX_CLIP_BYTES = 3_000_000;
export type SttErrorCode = "not_configured" | "busy" | "timeout" | "bad_audio" | "failed";
export class SttError extends Error { constructor(readonly code: SttErrorCode, message: string) { super(message); } }
export function localSpeechOrigin(): URL | null {
  try {
    return process.env.LOCAL_STT_URL ? loopbackUrl(process.env.LOCAL_STT_URL) : null;
  } catch {
    return null;
  }
}
let activeSpeech = 0;
export async function transcribeClip(audio: Blob, mime: string, lang?: SttLang): Promise<string> {
  const origin = localSpeechOrigin();
  if (!origin) throw new SttError("not_configured", "Local transcription service not configured; type manually.");
  const ext = mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
  const form = new FormData();
  form.append("file", audio, `clip.${ext}`);
  form.append("model", process.env.LOCAL_STT_MODEL || "whisper-large-v3");
  if (lang) form.append("language", lang.split("-")[0]);
  if (activeSpeech >= 2) throw new SttError("busy", "Local speech service busy; retry");
  activeSpeech++;
  try {
    const res = await fetch(new URL("/v1/audio/transcriptions", origin), { method: "POST", body: form, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new SttError(res.status === 429 ? "busy" : "failed", "Local transcription unavailable");
    return z.object({ text: z.string().trim() }).parse(await res.json()).text;
  } catch (e) {
    if (e instanceof SttError) throw e;
    throw new SttError(e instanceof Error && ["TimeoutError", "AbortError"].includes(e.name) ? "timeout" : "failed", "Local transcription unavailable");
  } finally { activeSpeech--; }
}
