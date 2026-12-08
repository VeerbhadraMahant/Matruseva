import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getClaimsBounded, isSupabaseAuthCookie } from "@/lib/supabase/claims";
import { isDemoSession } from "@/lib/demo";
import { getDemoDoctorProfile } from "@/lib/demo-data";

export interface CurrentUser {
  userId: string;
  clinicId: string;
  clinicName: string;
  fullName: string;
  email?: string;
  profileCreatedAt?: string;
  role: "doctor" | "staff";
  isDemo?: boolean;
}

export function isDemoActive(cookieStore?: { get(name: string): { value?: string } | undefined }): boolean {
  return isDemoSession(cookieStore);
}

// getClaims() verifies the JWT locally against the project's ES256 JWKS, so
// unlike getUser() it costs no Auth-server round trip. cache() dedupes this
// across the layout, page and nested components within one request.
async function loadCurrentUser(api: boolean): Promise<CurrentUser> {
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  if (isDemo) {
    return {
      userId: "demo-doctor-id",
      clinicId: "demo-clinic-id",
      clinicName: "MatruSetu Demo Clinic",
      fullName: getDemoDoctorProfile().fullName,
      role: "doctor",
      isDemo: true,
    };
  }

  const supabase = await createClient();
  const { userId, email, transient } = await getClaimsBounded(supabase);
  if (transient && cookieStore.getAll().some(c => isSupabaseAuthCookie(c.name))) { if (api) throw new ApiAuthError(503); throw new Error("Unable to verify the session. Retry."); }
  if (!userId) { if (api) throw new ApiAuthError(401); redirect("/login"); }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("clinic_id, full_name, role, created_at, clinics(name)")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) { if (api) throw new ApiAuthError(503); throw new Error("Unable to load clinic profile. Retry."); }
  if (!profile) { if (api) throw new ApiAuthError(403); redirect("/onboarding"); }

  return {
    userId,
    clinicId: profile.clinic_id,
    clinicName: (profile.clinics as { name: string } | null)?.name ?? "",
    fullName: profile.full_name,
    email,
    profileCreatedAt: profile.created_at,
    role: profile.role as CurrentUser["role"],
  };
}
export const getCurrentUser = cache(() => loadCurrentUser(false));
export class ApiAuthError extends Error { constructor(readonly status: 401 | 403 | 503) { super("API authorization unavailable"); } }
export const requireApiUser = () => loadCurrentUser(true);
export function apiAuthResponse(error: unknown): Response | null {
  if (!(error instanceof ApiAuthError)) return null;
  const code = error.status === 401 ? "unauthorized" : error.status === 403 ? "forbidden" : "auth_unavailable";
  return Response.json({ code }, { status: error.status });
}
