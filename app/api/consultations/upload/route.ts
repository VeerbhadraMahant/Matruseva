import { boundedBody, BodyTooLargeError } from "@/lib/boundedBody";
import { requireApiUser, apiAuthResponse } from "@/lib/auth";
import { MAX_PARTS, ScribeError, partFileName, uploadPart, verifyJobToken } from "@/lib/consultation";
import { loadConsultationPatient } from "@/lib/consultationAccess";
import { isConsultationRecordingEnabled } from "@/lib/consultationConfig";
import { SttError } from "@/lib/localSpeech";

// Vercel rejects function bodies over 4.5 MB; the recorder rotates parts well below this.
const MAX_BYTES = 4_400_000;

/** Receives one recorded audio part and processes it through the local transcription service. */
export async function POST(request: Request) {
  if (!isConsultationRecordingEnabled()) return Response.json({ error: "Consultation recording is unavailable." }, { status: 404 });
  try {
    const me = await requireApiUser();
    if (!me.isDemo) return Response.json({ error: "Consultation recording is unavailable." }, { status: 404 });
    const job = verifyJobToken(request.headers.get("x-consult-token"), me);
    if (!job) return Response.json({ error: "Recording session expired." }, { status: 403 });

    const rawIndex = request.headers.get("x-part-index");
    const index = rawIndex && /^(0|[1-9]\d*)$/.test(rawIndex) ? Number(rawIndex) : NaN;
    if (!Number.isInteger(index) || index < 0 || index >= MAX_PARTS) return Response.json({ error: "Invalid part." }, { status: 400 });

    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("audio/")) return Response.json({ error: "Expected audio." }, { status: 415 });
    if (!(await loadConsultationPatient(job.patientId, me))) return Response.json({ error: "Patient not found." }, { status: 404 });

    const audio = await boundedBody(request, MAX_BYTES);
    if (!audio.byteLength) return Response.json({ error: "Empty recording." }, { status: 400 });
    if (audio.byteLength > MAX_BYTES) return Response.json({ error: "Recording part too large." }, { status: 413 });

    await uploadPart(job.jobId, partFileName(index, type), audio, type.split(";")[0]);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof BodyTooLargeError) return Response.json({ error: "Recording part too large." }, { status: 413 });
    const auth = apiAuthResponse(e);
    if (auth) return auth;
    if (e instanceof SttError) {
      if (e.code === "timeout") return Response.json({ error: "Local transcription timed out. Use manual notes or try a shorter recording." }, { status: 504 });
      if (e.code === "busy") return Response.json({ error: "Local transcription is busy. Try again shortly." }, { status: 429 });
      return Response.json({ error: "Local transcription could not read the recording. Use manual notes or try again." }, { status: 422 });
    }
    if (e instanceof ScribeError) return Response.json({ error: "The recording part could not be accepted. Start a new recording or use manual notes." }, { status: 422 });
    console.error("Local consultation upload failed");
    return Response.json({ error: "Upload failed." }, { status: 500 });
  }
}
