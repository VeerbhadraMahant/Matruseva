import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDemoStore } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/server";

/** Confirm current chart access before accepting or returning a recording. */
export async function loadConsultationPatient(patientId: string, me: CurrentUser) {
  if (me.isDemo) {
    const patient = getDemoStore().patients.find((row) => row.id === patientId);
    return patient ? { name: patient.name, address: patient.address ?? null } : null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("patients").select("name, address")
    .eq("id", patientId).eq("clinic_id", me.clinicId).maybeSingle();
  if (error) throw error;
  return data;
}
