import { expect, it, vi } from "vitest";
import { logout } from "./actions";

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    getAll: () => [{ name: "sb-local-auth-token.0" }, { name: "sb-local-auth-token.1" }, { name: "language" }],
    delete: mocks.remove,
  }),
}));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`redirect:${path}`); } }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signOut: mocks.signOut } }),
}));
vi.mock("@/lib/i18n/server", () => ({ getT: vi.fn() }));

it("clears the local session and redirects when remote sign-out is unavailable", async () => {
  vi.stubEnv("DEMO_MODE", "0");
  mocks.signOut.mockRejectedValue(new Error("Synthetic Auth outage"));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    await expect(logout()).rejects.toThrow("redirect:/login");
    expect(mocks.remove.mock.calls).toEqual([
      ["matrusetu_demo"],
      ["matrusetu_recovery"],
      ["sb-local-auth-token.0"],
      ["sb-local-auth-token.1"],
    ]);
  } finally {
    warn.mockRestore();
    vi.unstubAllEnvs();
  }
});
