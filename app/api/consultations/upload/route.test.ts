import { describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mock = vi.hoisted(() => ({
  patient: vi.fn(),
  upload: vi.fn(),
  user: { clinicId: "test-clinic", userId: "test-doctor" },
}));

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

describe("consultation upload", () => {
  it("rejects a recording part when the authorized patient record is unavailable", async () => {
    mock.patient.mockResolvedValue(null);
    const request = new Request("http://localhost/api/consultations/upload", {
      method: "POST",
      headers: { "x-consult-token": "synthetic-token", "x-part-index": "0", "Content-Type": "audio/wav" },
      body: new Uint8Array([1]),
    });
    const response = await POST(request);
    expect(response.status).toBe(404);
    expect(mock.patient).toHaveBeenCalledWith("synthetic-patient", mock.user);
    expect(request.bodyUsed).toBe(false);
    expect(mock.upload).not.toHaveBeenCalled();
  });
});
