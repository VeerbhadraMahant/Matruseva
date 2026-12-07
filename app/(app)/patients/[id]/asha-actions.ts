"use server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
export async function updateAshaContact(patientId: string, name: string, phone: string): Promise<{ error: string | null }> {
  const me = await getCurrentUser();
  const parsed = z.object({ name: z.string().trim().max(120), phone: z.string().trim().regex(/^(?:\+?[0-9][0-9 ()-]{5,19})?$/) }).safeParse({ name, phone });
  if (me.isDemo || me.role !== "doctor" || !parsed.success) return { error: "Live doctor authorization and valid contact required" };
  const supabase = await createClient();
  const updated = await supabase.from("patients").update({ asha_name: parsed.data.name || null, asha_phone: parsed.data.phone || null }).eq("id", patientId).eq("clinic_id", me.clinicId).select("id");
  if (updated.error || !updated.data?.length) return { error: "Contact could not be saved" };
  revalidatePath(`/patients/${patientId}`); revalidatePath(`/patients/${patientId}/report`); return { error: null };
}
