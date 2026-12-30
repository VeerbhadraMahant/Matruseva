import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { login, logout, requestPasswordReset, signup, updatePassword } from "./actions";
import { GET as authCallback } from "@/app/auth/callback/route";
import { DEMO_COOKIE, DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { createRecoveryProof, RECOVERY_COOKIE } from "@/lib/passwordRecovery";
import type { NextRequest } from "next/server";

const jar = vi.hoisted(() => new Map<string, string>());
const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(),
  getClaims: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(), exchangeCodeForSession: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ origin: "https://clinic.example" }),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`redirect:${path}`); } }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key }) }));

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const real = { email: "doctor@clinic.example", password: "test-password" };
const callback = (query: string) =>
  authCallback({ nextUrl: new URL(`https://clinic.example/auth/callback?${query}`) } as unknown as NextRequest);

beforeEach(() => {
  vi.resetAllMocks();
  jar.clear();
  jar.set(DEMO_COOKIE, "1");
  vi.stubEnv("DEMO_MODE", "1");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://placeholder.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "placeholder");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "unit-test-key");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://clinic.example");
});
afterEach(() => vi.unstubAllEnvs());

describe("real accounts while DEMO_MODE=1", () => {
  it("leaves the demo on a real login, but not on a failed one", async () => {
    auth.signInWithPassword.mockResolvedValueOnce({ error: { message: "bad" } });
    await expect(login({ error: null }, form(real))).resolves.toEqual({ error: "auth.error.credentials" });
    expect(jar.has(DEMO_COOKIE)).toBe(true);

    auth.signInWithPassword.mockResolvedValueOnce({ error: null });
    await expect(login({ error: null }, form(real))).rejects.toThrow("redirect:/today");
    expect(jar.has(DEMO_COOKIE)).toBe(false);
  });

  it("leaves the demo on a real signup", async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(signup({ error: null }, form(real))).rejects.toThrow("redirect:/onboarding");
    expect(jar.has(DEMO_COOKIE)).toBe(false);
  });

  it("leaves the demo on a Google sign-in", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ data: { session: {} }, error: null });
    expect((await callback("code=abc")).headers.get("location")).toBe("https://clinic.example/today");
    expect(jar.has(DEMO_COOKIE)).toBe(false);
  });

  it("emails a real user's reset link, but not the demo account's", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    await expect(requestPasswordReset({ error: null }, form({ email: DEMO_EMAIL }))).resolves.toEqual({ error: null, resetDemo: true });
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();

    await expect(requestPasswordReset({ error: null }, form({ email: real.email }))).resolves.toEqual({ error: null, checkEmail: true });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledOnce();
  });

  it("sets a new password only with a valid recovery proof", async () => {
    const passwords = form({ password: "new-password", confirmPassword: "new-password" });
    auth.getClaims.mockResolvedValue({ data: { claims: { session_id: "session-1" } } });
    auth.updateUser.mockResolvedValue({ error: null });
    await expect(updatePassword({ error: null }, passwords)).resolves.toEqual({ error: "auth.reset.expired" });
    expect(auth.updateUser).not.toHaveBeenCalled();

    jar.set(RECOVERY_COOKIE, createRecoveryProof("session-1")!);
    await expect(updatePassword({ error: null }, passwords)).rejects.toThrow("redirect:/today");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "new-password" });
    expect(jar.has(DEMO_COOKIE)).toBe(false);
  });

  it("ends a real session too when signing out of the demo", async () => {
    jar.set("sb-local-auth-token.0", "session");
    auth.signOut.mockResolvedValue({ error: null });
    await expect(logout()).rejects.toThrow("redirect:/login");
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect([...jar.keys()]).toEqual([]);
  });

  it("still starts and ends a demo without calling Supabase", async () => {
    jar.clear();
    await expect(login({ error: null }, form({ email: DEMO_EMAIL, password: DEMO_PASSWORD }))).rejects.toThrow("redirect:/today");
    expect(jar.get(DEMO_COOKIE)).toBe("1");
    await expect(logout()).rejects.toThrow("redirect:/login");
    expect(jar.has(DEMO_COOKIE)).toBe(false);
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
