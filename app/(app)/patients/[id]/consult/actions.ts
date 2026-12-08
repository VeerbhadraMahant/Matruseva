"use server";

import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { loadConsultationPatient } from "@/lib/consultationAccess";
import { isConsultationRecordingEnabled } from "@/lib/consultationConfig";
import { STT_LANGS, type SttLang } from "@/lib/localSpeech";
import {
  ScribeError,
  createJob,
  downloadTranscript,
  getJobStatus,
  knownTerms,
  signJobToken,
  startJob,
  summarize,
  verifyJobToken,
  type ConsultSummary,
  type Segment,
} from "@/lib/consultation";

export type CheckResult =
  | { state: "processing" }
  | { state: "done"; segments: Segment[]; summary: ConsultSummary | null; summaryError: string | null }
  | { state: "error"; error: string };

function message(e: unknown): string {
  unstable_rethrow(e); // let getCurrentUser's login/onboarding redirects through
  if (e instanceof ScribeError) return e.message;
  console.error("[consult]", e);
  return "Something went wrong. Please try again.";
}

async function authorize(token: string) {
  if (!isConsultationRecordingEnabled()) throw new ScribeError("Consultation recording is unavailable. Enter notes manually.");
  const me = await getCurrentUser();
  if (!me.isDemo) throw new ScribeError("Consultation recording is unavailable. Enter notes manually.");
  const job = verifyJobToken(token, me);
  if (!job) throw new ScribeError("This recording session has expired. Please record again.");
  return { me, job };
}

export async function startConsultation(patientId: string, consent: boolean, language?: SttLang): Promise<{ token: string } | { error: string }> {
  try {
    if (!isConsultationRecordingEnabled()) return { error: "Consultation recording is unavailable. Enter notes manually." };
    const me = await getCurrentUser();
    if (!me.isDemo) return { error: "Consultation recording is unavailable. Enter notes manually." };
    if (consent !== true) return { error: "Patient consent is required before recording." };
    if (language !== undefined && !STT_LANGS.includes(language)) return { error: "Choose a supported recording language." };
    if (typeof patientId !== "string" || !(await loadConsultationPatient(patientId, me))) return { error: "Patient not found." };
    const jobId = await createJob(language);
    return { token: signJobToken({ jobId, patientId, clinicId: me.clinicId, userId: me.userId }) };
  } catch (e) {
    return { error: message(e) };
  }
}

export async function finishConsultation(token: string, expectedParts: number): Promise<{ error: string | null }> {
  try {
    const { me, job } = await authorize(token);
    if (!(await loadConsultationPatient(job.patientId, me))) return { error: "Patient not found." };
    await startJob(job.jobId, expectedParts);
    return { error: null };
  } catch (e) {
    return { error: message(e) };
  }
}

/** Polled by the client. Uses the local in-memory recording job; drafts are lost on restart. */
export async function checkConsultation(token: string): Promise<CheckResult> {
  try {
    const { me, job } = await authorize(token);
    const status = await getJobStatus(job.jobId);
    if (status.job_state === "Failed") {
      return { state: "error", error: status.error_message || "Transcription failed. Please record again." };
    }
    if (status.job_state !== "Completed") return { state: "processing" };

    const patient = await loadConsultationPatient(job.patientId, me);
    if (!patient) throw new ScribeError("Patient not found.");
    const segments = await downloadTranscript(job.jobId, status);
    if (!segments.length) return { state: "done", segments, summary: null, summaryError: "No speech was detected in the recording." };

    try {
      const terms = await knownTerms({ patientName: patient.name, doctorName: me.fullName, address: patient.address });
      return { state: "done", segments, summary: await summarize(segments, terms), summaryError: null };
    } catch (e) {
      // The doctor still gets the raw transcript when the summary step fails or is withheld.
      return { state: "done", segments, summary: null, summaryError: message(e) };
    }
  } catch (e) {
    return { state: "error", error: message(e) };
  }
}
