import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { ScribeError } from "@/lib/consultation";
import { SttError } from "@/lib/localSpeech";

const mock = vi.hoisted(() => ({
  patient: vi.fn(),
  upload: vi.fn(),
  user: { clinicId: "test-clinic", userId: "test-doctor", isDemo: true },
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/auth", () => ({
  requireApiUser: async () => mock.user,
  apiAuthResponse: () => null,
}));
vi.mock("@/lib/consultationAccess", () => ({ loadConsultationPatient: mock.patient }));
vi.mock("@/lib/consultation", () => ({
  MAX_PARTS: 20,
  verifyJobToken: () => ({ jobId: "synthetic-job", patientId: "synthetic-patient" }),
  partFileName: () => "0.wav",
  uploadPart: mock.upload,
  ScribeError: class extends Error {},
}));

function recording() {
  return new Request("http://localhost/api/consultations/upload", {
    method: "POST",
    headers: { "x-consult-token": "synthetic-token", "x-part-index": "0", "Content-Type": "audio/wav" },
    body: new Uint8Array([1]),
  });
}

function configureLocalSpeech() {
  vi.stubEnv("DEMO_MODE", "1");
  vi.stubEnv("MATRUSEVA_MARKET_PREVIEW", "0");
  vi.stubEnv("ENABLE_CONSULTATION_RECORDING", "1");
  vi.stubEnv("LOCAL_STT_URL", "http://127.0.0.1:11434");
  vi.stubEnv("LOCAL_LLM_URL", "http://127.0.0.1:11435");
  vi.stubEnv("CONSULT_JOB_SECRET", "test-only-signing-secret-with-32-characters");
}

describe("consultation upload", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetAllMocks();
    mock.user.isDemo = true;
  });

  it("rejects the audio before reading it when recording is disabled", async () => {
    configureLocalSpeech();
    vi.stubEnv("ENABLE_CONSULTATION_RECORDING", "0");
    const request = recording();
    expect((await POST(request)).status).toBe(404);
    expect(request.bodyUsed).toBe(false);
    expect(mock.upload).not.toHaveBeenCalled();
  });

  it("rejects a recording part when the authorized patient record is unavailable", async () => {
    configureLocalSpeech();
    mock.patient.mockResolvedValue(null);
    const request = recording();
    const response = await POST(request);
    expect(response.status).toBe(404);
    expect(mock.patient).toHaveBeenCalledWith("synthetic-patient", mock.user);
    expect(request.bodyUsed).toBe(false);
    expect(mock.upload).not.toHaveBeenCalled();
  });

  it("reports a model timeout separately from an upload error", async () => {
    configureLocalSpeech();
    mock.patient.mockResolvedValue({ name: "Synthetic Patient" });
    mock.upload.mockRejectedValue(new SttError("timeout", "Synthetic timeout"));
    const response = await POST(recording());
    expect(response.status).toBe(504);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("manual notes") });
  });

  it.each([
    ["DEMO_MODE", "0"],
    ["MATRUSEVA_MARKET_PREVIEW", "1"],
    ["LOCAL_STT_URL", "https://speech.invalid"],
    ["LOCAL_LLM_URL", "https://summary.invalid"],
  ])("blocks the upload before reading audio when %s is %s", async (name, value) => {
    configureLocalSpeech();
    vi.stubEnv(name, value);
    const request = recording();
    expect((await POST(request)).status).toBe(404);
    expect(request.bodyUsed).toBe(false);
    expect(mock.upload).not.toHaveBeenCalled();
  });

  it("blocks real clinic sessions in a demo-capable environment", async () => {
    configureLocalSpeech();
    mock.user.isDemo = false;
    const request = recording();
    expect((await POST(request)).status).toBe(404);
    expect(request.bodyUsed).toBe(false);
    expect(mock.patient).not.toHaveBeenCalled();
  });

  it.each([["busy", 429], ["failed", 422]] as const)("returns a fixed message for a %s speech service", async (code, status) => {
    configureLocalSpeech();
    mock.patient.mockResolvedValue({ name: "Synthetic Patient" });
    const adapterDetail = "Synthetic transcript fragment and internal address";
    mock.upload.mockRejectedValue(new SttError(code, adapterDetail));
    const response = await POST(recording());
    expect(response.status).toBe(status);
    expect((await response.json()).error).not.toContain(adapterDetail);
  });

  it("stops automatic retries for a rejected recording part", async () => {
    configureLocalSpeech();
    mock.patient.mockResolvedValue({ name: "Synthetic Patient" });
    mock.upload.mockRejectedValue(new ScribeError("Internal recording job detail"));
    const response = await POST(recording());
    expect(response.status).toBe(422);
    expect((await response.json()).error).toContain("manual notes");
  });
});
