import { boundedFormData, BodyTooLargeError } from "@/lib/boundedBody";
import { requireApiUser, apiAuthResponse } from "@/lib/auth";
import { MAX_CLIP_BYTES, STT_LANGS, SttError, localSpeechOrigin, transcribeClip, type SttLang } from "@/lib/localSpeech";

const HTTP_STATUS = { not_configured: 503, busy: 429, timeout: 504, bad_audio: 422, failed: 502 } as const;

export async function GET() {
  try {
    await requireApiUser();
    return Response.json({ localServer: localSpeechOrigin() !== null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    return apiAuthResponse(e) ?? Response.json({ code: "failed" }, { status: 500 });
  }
}

/** Short vitals dictation -> transcript via local speech-to-text. Signed-in clinic user or demo session only. */
export async function POST(request: Request) {
  try {
    await requireApiUser();

    if (Number(request.headers.get("content-length") ?? 0) > MAX_CLIP_BYTES + 65_536) return Response.json({ code: "bad_audio" }, { status: 413 });

    const form = await boundedFormData(request, MAX_CLIP_BYTES + 65_536).catch((error: unknown) => { if (error instanceof BodyTooLargeError) throw error; return null; });
    const audio = form?.get("audio");
    const lang = form?.get("lang");
    if (!(audio instanceof File) || !STT_LANGS.includes(lang as SttLang)) return Response.json({ code: "bad_audio" }, { status: 400 });
    if (!audio.type.startsWith("audio/")) return Response.json({ code: "bad_audio" }, { status: 415 });
    if (audio.size === 0) return Response.json({ code: "bad_audio" }, { status: 400 });
    if (audio.size > MAX_CLIP_BYTES) return Response.json({ code: "bad_audio" }, { status: 413 });

    const transcript = await transcribeClip(audio, audio.type, lang as SttLang);
    return Response.json({ transcript });
  } catch (e) {
    if (e instanceof BodyTooLargeError) return Response.json({ code: "bad_audio" }, { status: 413 });
    const auth = apiAuthResponse(e);
    if (auth) return auth;
    if (e instanceof SttError) return Response.json({ code: e.code }, { status: HTTP_STATUS[e.code] });
    return Response.json({ code: "failed" }, { status: 500 });
  }
}
