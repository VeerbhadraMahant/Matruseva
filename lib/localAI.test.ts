import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { loopbackUrl } from "./localAI";

describe("loopbackUrl", () => {
  it.each(["http://localhost:11434", "http://127.0.0.1:11434", "http://[::1]:11434", "http://localhost"])("accepts %s", (raw) => {
    expect(loopbackUrl(raw).hostname).toBe(new URL(raw).hostname);
  });
  it.each([
    "http://localhost.evil.com",
    "http://localhost.evil.com:11434",
    "http://evil.com/localhost",
    "http://user@localhost:11434",
    "http://user:pw@127.0.0.1:11434",
    "http://example.com:11434",
    "http://192.168.1.5:11434",
    "http://0.0.0.0:11434",
    "https://localhost:11434",
    "http://localhost:11434/api",
    "http://localhost:11434/?x=1",
    "http://localhost:11434/#x",
    "ftp://localhost",
    "not a url",
  ])("rejects %s", (raw) => {
    expect(() => loopbackUrl(raw)).toThrow();
  });
});
