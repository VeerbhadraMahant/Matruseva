import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createJob, getJobStatus, joinOutputs, knownTerms, partFileName, signJobToken, summarize, uploadPart, verifyJobToken, type Segment } from "./consultation";
import type { KnownTerm } from "./deidentify";

describe("job token", () => {
  beforeEach(() => vi.stubEnv("CONSULT_JOB_SECRET", "a".repeat(32)));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  const payload = { jobId: "20261124_abc", patientId: "p2-sunita-verma", clinicId: "demo-clinic-id", userId: "synthetic-recorder" };

  it("round-trips a genuine token", () => {
    expect(verifyJobToken(signJobToken(payload), payload)).toMatchObject(payload);
  });

  it("admits only the recording owner in the original clinic", () => {
    const token = signJobToken(payload);
    expect(verifyJobToken(token, { ...payload, userId: "another-staff-member" })).toBeNull();
    expect(verifyJobToken(token, { ...payload, clinicId: "another-clinic" })).toBeNull();
  });

  it("rejects tampered, foreign-key and expired tokens", () => {
    const token = signJobToken(payload);
    const [data, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...payload, clinicId: "other", exp: 9e9 })).toString("base64url");
    expect(verifyJobToken(`${forged}.${sig}`, payload)).toBeNull();
    expect(verifyJobToken(`${data}.${sig.slice(0, -2)}xx`, payload)).toBeNull();
    expect(verifyJobToken("garbage", payload)).toBeNull();
    expect(verifyJobToken(undefined, payload)).toBeNull();

    vi.stubEnv("CONSULT_JOB_SECRET", "b".repeat(32));
    expect(verifyJobToken(token, payload)).toBeNull();

    vi.stubEnv("CONSULT_JOB_SECRET", "a".repeat(32));
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 7 * 60 * 60 * 1000);
    expect(verifyJobToken(token, payload)).toBeNull();
  });
});

describe("joinOutputs", () => {
  const entry = (speaker_id: string, start: number, end: number, transcript: string) => ({
    speaker_id,
    start_time_seconds: start,
    end_time_seconds: end,
    transcript,
  });

  it("keeps a single part's speaker ids and timestamps", () => {
    const segs = joinOutputs([{ diarized_transcript: { entries: [entry("0", 0, 4, "नमस्ते"), entry("1", 4.5, 9, "BP 140/92")] } }]);
    expect(segs).toEqual([
      { speaker: "0", start: 0, text: "नमस्ते" },
      { speaker: "1", start: 4.5, text: "BP 140/92" },
    ]);
  });

  it("offsets later parts, scopes speakers per part, and falls back to the plain transcript", () => {
    const segs = joinOutputs([
      { diarized_transcript: { entries: [entry("0", 0, 300, "part one")] } },
      { transcript: "part two", diarized_transcript: { entries: [] } },
      { diarized_transcript: { entries: [entry("1", 2, 5, "  "), entry("0", 6, 8, "part three")] } },
    ]);
    expect(segs).toEqual([
      { speaker: "1.0", start: 0, text: "part one" },
      { speaker: "2.0", start: 300, text: "part two" },
      { speaker: "3.0", start: 306, text: "part three" },
    ]);
  });
});

describe("partFileName", () => {
  it("names parts by the recorder's container", () => {
    expect(partFileName(0, "audio/webm;codecs=opus")).toBe("0.webm");
    expect(partFileName(3, "audio/mp4")).toBe("3.mp4");
    expect(partFileName(1, "audio/ogg;codecs=opus")).toBe("1.ogg");
  });
});

describe("consultation job retention", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("LOCAL_STT_URL", "http://127.0.0.1:11434");
    vi.stubEnv("CONSULT_JOB_SECRET", "a".repeat(32));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("rejects a transcription that finishes after the job has expired", async () => {
    let finish: (response: Response) => void = () => { throw new Error("Transcription did not start"); };
    vi.stubGlobal("fetch", () => new Promise<Response>((resolve) => { finish = resolve; }));
    const job = await createJob("en-IN");
    const result = uploadPart(job, "0.wav", new Uint8Array([1]).buffer, "audio/wav");
    const rejected = expect(result).rejects.toThrow(/recording expired/i);
    await vi.advanceTimersByTimeAsync(6 * 60 * 60 * 1000);
    finish(Response.json({ text: "Synthetic text transcribed after expiration" }));
    await rejected;
    await expect(getJobStatus(job)).rejects.toThrow(/recording expired/i);
  });

  it("requires a signing secret before reserving a recording", async () => {
    vi.stubEnv("CONSULT_JOB_SECRET", "");
    await expect(createJob("en-IN")).rejects.toThrow(/signing secret/);
  });

  it("rejects concurrent duplicate processing and reuses a completed upload", async () => {
    let finish: (response: Response) => void = () => { throw new Error("Transcription did not start"); };
    const transcribe = vi.fn(() => new Promise<Response>((resolve) => { finish = resolve; }));
    vi.stubGlobal("fetch", transcribe);
    const job = await createJob("en-IN");
    const audio = new Uint8Array([1, 2]).buffer;
    const pending = uploadPart(job, "0.wav", audio, "audio/wav");
    await expect(uploadPart(job, "0.wav", audio, "audio/wav")).rejects.toMatchObject({ code: "busy" });
    finish(Response.json({ text: "Synthetic safety check" }));
    await pending;
    await uploadPart(job, "0.wav", audio, "audio/wav");
    await expect(uploadPart(job, "0.wav", new Uint8Array([2, 1]).buffer, "audio/wav")).rejects.toThrow(/part changed/i);
    expect(transcribe).toHaveBeenCalledTimes(1);
    expect(transcribe).toHaveBeenCalledWith(
      new URL("http://127.0.0.1:11434/v1/audio/transcriptions"),
      expect.objectContaining({ redirect: "error" }),
    );
  });
});

describe("summarize", () => {
  const terms: KnownTerm[] = [{ word: "Sunita Verma", placeholder: "[PATIENT]" }];
  const segments: Segment[] = [{ speaker: "0", start: 0, text: "Sunita ji, BP 140/92, call 9845012345." }];
  const ok = (response: string) => new Response(JSON.stringify({ response, done: true, done_reason: "stop" }), { status: 200 });
  const full = { complaints: [], history: [], findings: ["BP 140/92"], assessment: [], plan: [], advice: [], followUp: [], redFlags: [] };
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => { vi.stubEnv("LOCAL_LLM_URL", "http://127.0.0.1:11434"); fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it("sends placeholders only to loopback and validates the response", async () => {
    fetchMock.mockResolvedValueOnce(ok(JSON.stringify(full)));
    expect(await summarize(segments, terms)).toEqual(full);
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://127.0.0.1:11434/api/generate");
    expect(fetchMock.mock.calls[0][1].redirect).toBe("error");
    const sent = fetchMock.mock.calls[0][1].body as string;
    expect(sent).toContain("[PATIENT]"); expect(sent).toContain("[PHONE]"); expect(sent).not.toMatch(/sunita|9845012345/i);
  });
  it("withholds identifying text", async () => {
    await expect(summarize([{ speaker: "0", start: 0, text: "Sunitabehen came" }], terms)).rejects.toThrow(/withheld/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("keeps the raw transcript out of the summary model when the writing system is unsupported", async () => {
    const unsupported = [{ speaker: "0", start: 0, text: "نمبر 9, 8, 4, 5, 0, 1, 2, 3, 4, 5" }];
    await expect(summarize(unsupported, terms)).rejects.toThrow(/unsupported writing system/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("withholds a generated draft containing a known identifier", async () => {
    fetchMock.mockResolvedValueOnce(ok(JSON.stringify({ ...full, findings: ["Sunita: BP 140/92"] })));
    await expect(summarize(segments, terms)).rejects.toThrow(/personal details/);
  });
  it("rejects invalid JSON or fields and never switches to a cloud service", async () => {
    fetchMock.mockResolvedValueOnce(ok(JSON.stringify({ ...full, plan: "not a list" }))).mockResolvedValueOnce(ok("not json"));
    await expect(summarize(segments, terms)).rejects.toThrow(); await expect(summarize(segments, terms)).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("fails closed on outage and non-loopback configuration", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 503 }));
    await expect(summarize(segments, terms)).rejects.toThrow();
    vi.stubEnv("LOCAL_LLM_URL", "https://example.com");
    await expect(summarize(segments, terms)).rejects.toThrow(); expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("knownTerms", () => {
  it("keeps only distinctive address words and strips the doctor title", async () => {
    const terms = await knownTerms({ patientName: "Sunita Verma", doctorName: "Dr. Pooja Deshmukh", address: "Flat No. 4, Near Kothrud Road, Pune" });
    const latin = terms.filter((t) => t.word !== "x");
    expect(latin).toEqual([
      { word: "Sunita Verma", placeholder: "[PATIENT]" },
      { word: "Pooja Deshmukh", placeholder: "[DOCTOR]" },
      { word: "Kothrud Pune", placeholder: "[PLACE]" },
    ]);
  });

  it("keeps Devanagari address words whole", async () => {
    const terms = await knownTerms({ patientName: "Sunita", doctorName: "Dr Demo", address: "कोथरूड, पुणे" });
    expect(terms.find((t) => t.placeholder === "[PLACE]" && t.word !== "x")?.word).toBe("कोथरूड पुणे");
  });

  it("refuses a record without a patient name", async () => {
    await expect(knownTerms({ patientName: " ", doctorName: "Dr Demo" })).rejects.toThrow(/no name/);
  });
});
