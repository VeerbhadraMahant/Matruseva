"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { RECOVERY_COOKIE, verifyRecoveryProof } from "@/lib/passwordRecovery";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseAuthCookie } from "@/lib/supabase/claims";
import { getT } from "@/lib/i18n/server";
import type { Translator } from "@/lib/i18n/translate-client";
import { DEMO_COOKIE, DEMO_EMAIL, DEMO_PASSWORD, isDemoModeEnabled, isSupabaseConfigured } from "@/lib/demo";

export interface ActionResult {
  error: string | null;
  checkEmail?: boolean;
  resetDemo?: boolean;
}

const credentialsSchema = (t: Translator) =>
  z.object({
    email: z.email(t("auth.error.email")),
    password: z.string().min(8, t("auth.error.passwordLength")),
  });

async function startDemoSession(): Promise<never> {
  if (!isDemoModeEnabled()) redirect("/login");
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/today");
}

export async function loginDemo(): Promise<void> {
  await startDemoSession();
}

export async function login(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const parsed = credentialsSchema(t).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Demo bypass mode for offline evaluation / local testing
  if (
    parsed.data.email.toLowerCase() === DEMO_EMAIL &&
    parsed.data.password === DEMO_PASSWORD
  ) {
    await startDemoSession();
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: t("auth.error.credentials") };
  }

  // A leftover demo cookie would keep this real user in the demo clinic.
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/today");
}

export async function signup(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const parsed = credentialsSchema(t).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Demo bypass mode: allow signing up with demo credentials
  if (
    parsed.data.email.toLowerCase() === DEMO_EMAIL &&
    parsed.data.password === DEMO_PASSWORD
  ) {
    await startDemoSession();
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(parsed.data);
  if (error) {
    return { error: error.message };
  }
  (await cookies()).delete(DEMO_COOKIE);

  // If email confirmation is required, signUp succeeds but returns no
  // active session — there's nothing to onboard into yet.
  if (!data.session) {
    return { error: null, checkEmail: true };
  }

  redirect("/onboarding");
}

export async function requestPasswordReset(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const email = z.email().safeParse(formData.get("email"));
  if (!email.success) return { error: t("auth.error.email") };
  if (isDemoModeEnabled() && (email.data.toLowerCase() === DEMO_EMAIL || !isSupabaseConfigured())) return { error: null, resetDemo: true };
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return { error: t("auth.reset.unavailable") };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (await headers()).get("origin");
  if (!siteUrl) return { error: t("auth.reset.unavailable") };
  const redirectTo = new URL("/auth/callback", siteUrl);
  redirectTo.searchParams.set("flow", "recovery");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: redirectTo.toString() });
  return error ? { error: t("auth.reset.unavailable") } : { error: null, checkEmail: true };
}

export async function updatePassword(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  if (!isSupabaseConfigured()) return { error: t("auth.reset.unavailable") };
  const password = z.string().min(8).safeParse(formData.get("password"));
  if (!password.success) return { error: t("auth.error.passwordLength") };
  if (password.data !== formData.get("confirmPassword")) return { error: t("auth.reset.passwordMismatch") };

  const cookieStore = await cookies();
  const proof = cookieStore.get(RECOVERY_COOKIE)?.value;
  if (!proof) return { error: t("auth.reset.expired") };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!verifyRecoveryProof(proof, data?.claims.session_id)) return { error: t("auth.reset.expired") };

  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: t("auth.reset.updateError") };
  cookieStore.delete(RECOVERY_COOKIE);
  cookieStore.delete(DEMO_COOKIE);
  redirect("/today");
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  const demo = isDemoModeEnabled() && cookieStore.get(DEMO_COOKIE)?.value === "1";
  cookieStore.delete(DEMO_COOKIE);
  cookieStore.delete(RECOVERY_COOKIE);
  // A real session can sit underneath the demo; end that one too.
  if (demo && !cookieStore.getAll().some((c) => isSupabaseAuthCookie(c.name))) redirect("/login");
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.warn("Remote sign-out could not be confirmed");
  } catch {
    console.warn("Remote sign-out could not be confirmed");
  } finally {
    for (const cookie of cookieStore.getAll()) {
      if (isSupabaseAuthCookie(cookie.name)) cookieStore.delete(cookie.name);
    }
  }
  redirect("/login");
}

const onboardingSchema = (t: Translator) =>
  z.object({
    clinicName: z.string().min(2, t("auth.error.clinicName")),
    doctorFullName: z.string().min(2, t("auth.error.fullName")),
  });

export async function completeOnboarding(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const parsed = onboardingSchema(t).safeParse({
    clinicName: formData.get("clinicName"),
    doctorFullName: formData.get("doctorFullName"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: t("auth.error.sessionExpired") };
  }

  const { error } = await supabase.rpc("create_clinic_and_profile", {
    clinic_name: parsed.data.clinicName,
    doctor_full_name: parsed.data.doctorFullName,
  });
  if (error) {
    return { error: error.message };
  }

  redirect("/today");
}
