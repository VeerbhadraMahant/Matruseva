"use server";

import { isPageCoverage, type PageCoverage } from "@/lib/ocrPages";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import {
  addDemoDocument,
  assignDemoDocument,
  deleteDemoDocument,
  getDemoPatientDetail,
  getDemoStore,
  updateDemoDocumentOcr,
} from "@/lib/demo-data";
import type { ActionResult } from "@/app/(app)/patients/[id]/actions";

export type { ActionResult };

const assignSchema = (choosePatient: string) =>
  z.object({
    patientId: z.string().min(1, choosePatient),
    docType: z.enum(["report", "scan", "prescription", "case_paper", "register_page", "other"]),
    docDate: z.iso.date().optional().or(z.literal("")),
    careEventId: z.string().optional().or(z.literal("")),
  });

export async function uploadDemoDocumentAction(data: {
  clinicId: string;
  folder?: string;
  fixedDocType?: string;
  docDate?: string;
  source: string;
  fileName: string;
  dataUrl?: string;
  patientId?: string;
}): Promise<{ error: string | null; id?: string }> {
  const me = await getCurrentUser();
  if (!me.isDemo) {
    return { error: "Demo upload is only available in demo sessions" };
  }
  const doc = addDemoDocument({
    clinicId: me.clinicId,
    folder: data.folder,
    docType: data.fixedDocType ?? "other",
    docDate: data.docDate || null,
    source: data.source,
    dataUrl: data.dataUrl,
    patientId: data.patientId,
    ocrStatus: "pending",
  });
  revalidatePath("/documents");
  if (data.patientId) revalidatePath(`/patients/${data.patientId}`);
  if (data.folder === "opd-register") {
    revalidatePath("/opd");
  }
  return { error: null, id: doc.id };
}

/** Demo-store counterpart of the browser's Supabase update once OCR finishes. */
export async function updateDemoDocumentOcrAction(
  documentId: string,
  ocr: { status: "done" | "failed"; text?: string; engine?: string; coverage?: import("@/lib/ocrPages").PageCoverage },
): Promise<{ error: string | null }> {
  const me = await getCurrentUser();
  if (!me.isDemo) return { error: "Demo update is only available in demo sessions" };
  if (!updateDemoDocumentOcr(documentId, ocr)) return { error: "Document not found" };
  revalidatePath("/documents");
  revalidatePath("/opd");
  revalidatePath("/patients/[id]", "page");
  return { error: null };
}

export async function assignDocument(documentId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await getCurrentUser();
  const { t } = await getT();
  const raw = Object.fromEntries(formData.entries());
  const parsed = assignSchema(t("documents.error.choosePatient")).safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.path[0] === "patientId" ? t("documents.error.choosePatient") : t("documents.error.invalid") };
  }
  const { patientId, docType, docDate, careEventId } = parsed.data;

  if (me.isDemo) {
    assignDemoDocument(documentId, patientId, docType, docDate, careEventId);
    revalidatePath("/documents");
    revalidatePath(`/patients/${patientId}`);
    return { error: null };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc("assign_document_atomic", {
    p_document_id: documentId, p_patient_id: patientId, p_doc_type: docType,
    p_doc_date: docDate || null, p_care_event_id: careEventId || null,
  });
  if (error) return { error: error.message };

  revalidatePath("/documents");
  revalidatePath(`/patients/${patientId}`);
  return { error: null };
}

const patientSearchSchema = z.string().min(1);

export async function searchPatientsForAssign(query: string) {
  const me = await getCurrentUser();
  const parsed = patientSearchSchema.safeParse(query);
  if (!parsed.success) return [];

  if (me.isDemo) {
    const store = getDemoStore();
    const q = parsed.data.toLowerCase();
    return store.patients
      .filter((p) => (p.status ?? "active") === "active" && p.name.toLowerCase().includes(q))
      .slice(0, 10)
      .map((p) => ({ id: p.id, name: p.name, phone: p.phone ?? null }));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("patients")
    .select("id, name, phone")
    .eq("status", "active")
    .ilike("name", `%${parsed.data}%`)
    .order("name")
    .limit(10);

  if (error) throw new Error("Patient search unavailable");
  return data ?? [];
}

export async function getOpenCareEvents(patientId: string) {
  const me = await getCurrentUser();
  if (me.isDemo) {
    const detail = getDemoPatientDetail(patientId);
    if (!detail) return [];
    return detail.careEvents
      .filter((ce) => ce.status === "due" || ce.status === "overdue")
      .map((ce) => ({ id: ce.id, name: ce.name, status: ce.status }));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_event_status")
    .select("id, name, status")
    .eq("patient_id", patientId)
    .neq("status", "done")
    .neq("status", "skipped")
    .order("due_from");

  if (error) throw new Error("Care events unavailable");
  return (data ?? []).filter((ce): ce is typeof ce & { id: string } => ce.id !== null);
}

/** Returns null once the object is gone (remove() returns [] for an already-missing object, so list to verify), else an error message. */
async function removeStorageObject(supabase: Awaited<ReturnType<typeof createClient>>, path: string): Promise<string | null> {
  const removed = await supabase.storage.from("documents").remove([path]);
  if (removed.error) return "Storage cleanup failed; item retained for retry";
  if (removed.data?.length) return null;
  const slash = path.lastIndexOf("/");
  const objects = await supabase.storage.from("documents").list(path.slice(0, slash), { search: path.slice(slash + 1) });
  if (objects.error || !objects.data || objects.data.some(o => o.name === path.slice(slash + 1))) return "Storage cleanup not confirmed; item retained";
  return null;
}

const documentIdSchema = z.string().min(1);

export async function deleteDocument(documentId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  const { t } = await getT();
  const parsed = documentIdSchema.safeParse(documentId);
  if (!parsed.success) {
    return { error: t("documents.error.invalid") };
  }

  if (me.role !== "doctor") {
    return { error: t("documents.error.doctorOnly") };
  }

  if (me.isDemo) {
    const deleted = deleteDemoDocument(parsed.data);
    if (!deleted) {
      return { error: t("documents.error.notFound") };
    }
    revalidatePath("/documents");
    revalidatePath("/opd");
    if (deleted.patientId) {
      revalidatePath(`/patients/${deleted.patientId}`);
    }
    return { error: null };
  }

  const supabase = await createClient();
  const { data: doc, error: fetchError } = await supabase
    .from("documents")
    .select("id, patient_id, storage_path")
    .eq("id", parsed.data)
    .eq("clinic_id", me.clinicId)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }
  if (!doc) {
    return { error: t("documents.error.notFound") };
  }

  if (!doc.storage_path.startsWith(`${me.clinicId}/`)) return { error: "Storage ownership mismatch" };
  const queued = await supabase.rpc("delete_document_queued", { p_document_id: doc.id });
  if (queued.error || !queued.data) return { error: queued.error?.message ?? "Deletion could not be queued" };
  let cleanupError: string | null = null;
  try {
    if (await removeStorageObject(supabase, queued.data)) throw new Error("Storage removal not confirmed");
    const cleared = await supabase.from("document_cleanup").delete().eq("clinic_id", me.clinicId).eq("storage_path", queued.data);
    if (cleared.error) throw cleared.error;
  } catch {
    console.warn("[document cleanup] queued removal needs reconciliation", doc.id);
    cleanupError = "Document removed from list; storage cleanup is pending. Contact the clinic administrator.";
  }
  revalidatePath("/documents");
  revalidatePath("/opd");
  if (doc.patient_id) revalidatePath(`/patients/${doc.patient_id}`);
  return { error: cleanupError };
}

/** Confirmation binds to the exact OCR revision shown to the doctor; it never creates vitals. */
export async function confirmDocumentReview(id: string, pages: number[], expected: PageCoverage): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (me.role !== "doctor" || me.isDemo) return { error: "Signed-in doctor required" };
  const supabase = await createClient();
  const current = await supabase.from("documents").select("ocr_pages, ocr_status").eq("id", id).eq("clinic_id", me.clinicId).single();
  const coverage = current.data?.ocr_pages;
  if (current.error || current.data?.ocr_status !== "done" || !isPageCoverage(coverage) || !isPageCoverage(expected) || JSON.stringify(coverage) !== JSON.stringify(expected) || coverage.failedPages.length || !Array.isArray(pages) || pages.length !== coverage.totalPages || coverage.pages.some(p => !pages.includes(p.page))) return { error: "Incomplete or changed extraction; retry review" };
  const updated = await supabase.from("documents").update({ ocr_reviewed_at: new Date().toISOString(), ocr_reviewed_by: me.userId }).eq("id", id).eq("clinic_id", me.clinicId).eq("ocr_pages", JSON.stringify(current.data?.ocr_pages)).eq("ocr_status", "done").select("id");
  if (updated.error || !updated.data?.length) return { error: "Review could not be saved" };
  revalidatePath("/documents");
  revalidatePath("/patients/[id]", "page");
  return { error: null };
}

export async function retryDocumentCleanup(path: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (me.isDemo || me.role !== "doctor" || !path.startsWith(`${me.clinicId}/`)) return { error: "Doctor authorization required" };
  const supabase = await createClient();
  const queued = await supabase.from("document_cleanup").select("storage_path").eq("clinic_id", me.clinicId).eq("storage_path", path).maybeSingle();
  if (queued.error || !queued.data) return { error: "Cleanup item unavailable" };
  const reference = await supabase.from("documents").select("id").eq("clinic_id", me.clinicId).eq("storage_path", path).maybeSingle();
  if (reference.error) return { error: "Unable to verify storage ownership" };
  if (!reference.data) {
    const failure = await removeStorageObject(supabase, path);
    if (failure) return { error: failure };
  }
  const clear = await supabase.from("document_cleanup").delete().eq("clinic_id", me.clinicId).eq("storage_path", path);
  if (clear.error) return { error: "Cleanup queue could not be updated" };
  revalidatePath("/documents"); return { error: null };
}
