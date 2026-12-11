import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getClaimsBounded = vi.fn();
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({}) }));
vi.mock("./claims", async (orig) => ({ ...(await orig<typeof import("./claims")>()), getClaimsBounded: (...a: unknown[]) => getClaimsBounded(...a) }));
vi.mock("@/lib/demo", () => ({ isDemoSession: () => false, isSupabaseConfigured: () => true }));

import { updateSession } from "./middleware";

const req = () =>
  new NextRequest("http://localhost/patients", { headers: { cookie: "sb-abc-auth-token=x" } });

describe("updateSession with an unverifiable session cookie", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "k";
    getClaimsBounded.mockReset();
  });

  it("redirects to /login and deletes cookies on a real auth error", async () => {
    getClaimsBounded.mockResolvedValue({ failed: true });
    const res = await updateSession(req());
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
    expect(res.headers.get("set-cookie")).toMatch(/sb-abc-auth-token=;/);
  });

  it("returns 503 and keeps cookies on a timeout", async () => {
    getClaimsBounded.mockResolvedValue({ failed: true, transient: true });
    const res = await updateSession(req());
    expect(res.status).toBe(503);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});
