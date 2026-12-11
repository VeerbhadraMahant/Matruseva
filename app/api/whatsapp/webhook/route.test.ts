import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";

const { handle } = vi.hoisted(() => ({ handle: vi.fn(async () => ({ replyText: "ok" })) }));
vi.mock("@/lib/whatsappBot", () => ({ handleIncomingWhatsAppMessage: handle }));

import { GET, POST } from "./route";

const body = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [{ changes: [{ value: { messages: [{ type: "text", from: "919999999999", text: { body: "1" } }] } }] }],
});
const sign = (b: string, s: string) => "sha256=" + createHmac("sha256", s).update(b).digest("hex");
const post = (b: string, sig?: string) =>
  new NextRequest("http://x/api/whatsapp/webhook", {
    method: "POST",
    body: b,
    headers: sig ? { "x-hub-signature-256": sig } : {},
  });

beforeEach(() => {
  handle.mockClear();
  vi.stubEnv("ENABLE_WHATSAPP_WEBHOOK", "1");
});
afterEach(() => vi.unstubAllEnvs());

describe("whatsapp webhook", () => {
  it("stays disabled by default even when signing secrets exist", async () => {
    vi.stubEnv("ENABLE_WHATSAPP_WEBHOOK", "");
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "real");
    const verify = new NextRequest("http://x/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=real&hub.challenge=c");
    expect((await GET(verify)).status).toBe(404);
    expect((await POST(post(body, sign(body, "s")))).status).toBe(404);
    expect(handle).not.toHaveBeenCalled();
  });

  it("rejects a request beyond the body limit", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    expect((await POST(post("a".repeat(256 * 1024 + 1)))).status).toBe(413);
    expect(handle).not.toHaveBeenCalled();
  });

  it("GET rejects the old default token and an unset token", async () => {
    const url = "http://x/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=matrusetu_secret&hub.challenge=c";
    expect((await GET(new NextRequest(url))).status).toBe(403);
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "real");
    expect((await GET(new NextRequest(url))).status).toBe(403);
    expect((await GET(new NextRequest(url.replace("matrusetu_secret", "real")))).status).toBe(200);
  });

  it("POST fails closed when no app secret is configured", async () => {
    expect((await POST(post(body, sign(body, "s")))).status).toBe(503);
    expect(handle).not.toHaveBeenCalled();
  });

  it("POST rejects missing or wrong signatures", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    expect((await POST(post(body))).status).toBe(401);
    expect((await POST(post(body, sign(body, "wrong")))).status).toBe(401);
    expect(handle).not.toHaveBeenCalled();
  });

  it("POST rejects the old unauthenticated simulator payload", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    const sim = JSON.stringify({ messageText: "1", patientId: "p" });
    expect((await POST(post(sim))).status).toBe(401);
    expect((await POST(post(sim, sign(sim, "s")))).status).toBe(400);
    expect(handle).not.toHaveBeenCalled();
  });

  it("POST processes a correctly signed Meta payload", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    expect((await POST(post(body, sign(body, "s")))).status).toBe(200);
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it("POST passes the same deterministic UUID for a redelivered message id", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s");
    const withId = (id: string) =>
      JSON.stringify({
        object: "whatsapp_business_account",
        entry: [{ changes: [{ value: { messages: [{ id, type: "text", from: "919999999999", text: { body: "1" } }] } }] }],
      });
    for (const id of ["wamid.A", "wamid.A", "wamid.B"]) {
      const b = withId(id);
      await POST(post(b, sign(b, "s")));
    }
    const ids = handle.mock.calls.map((c) => (c as unknown as [{ clientRequestId: string }])[0].clientRequestId);
    expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).not.toBe(ids[2]);
  });
});
