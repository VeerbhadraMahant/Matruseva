import { describe, it, expect, vi, beforeEach } from "vitest";

const revalidatePathMock = vi.fn();
const getCurrentUserMock = vi.fn();
const createClientMock = vi.fn();
const deleteDemoDocumentMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));
vi.mock("@/lib/auth", () => ({
  getCurrentUser: () => getCurrentUserMock(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => createClientMock(),
}));
vi.mock("@/lib/i18n/server", () => ({
  getT: async () => ({
    locale: "en",
    t: (key: string) => key,
  }),
}));
vi.mock("@/lib/demo-data", () => ({
  addDemoDocument: vi.fn(),
  assignDemoDocument: vi.fn(),
  deleteDemoDocument: (id: string) => deleteDemoDocumentMock(id),
  getDemoPatientDetail: vi.fn(),
  getDemoStore: vi.fn(),
  updateDemoDocumentOcr: vi.fn(),
}));

import { deleteDocument } from "@/app/(app)/documents/actions";

describe("deleteDocument server action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks non-doctor roles from deleting documents", async () => {
    getCurrentUserMock.mockResolvedValue({
      userId: "staff-1",
      clinicId: "clinic-1",
      clinicName: "Clinic",
      fullName: "Staff",
      role: "staff",
      isDemo: false,
    });

    const res = await deleteDocument("doc-123");
    expect(res.error).toBe("documents.error.doctorOnly");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("deletes document from demo store when in demo mode", async () => {
    getCurrentUserMock.mockResolvedValue({
      userId: "demo-doctor-id",
      clinicId: "demo-clinic-id",
      clinicName: "Demo",
      fullName: "Dr. Demo",
      role: "doctor",
      isDemo: true,
    });
    deleteDemoDocumentMock.mockReturnValue({ patientId: "p-1", docType: "report" });

    const res = await deleteDocument("doc-demo-1");
    expect(res).toEqual({ error: null });
    expect(deleteDemoDocumentMock).toHaveBeenCalledWith("doc-demo-1");
    expect(revalidatePathMock).toHaveBeenCalledWith("/documents");
    expect(revalidatePathMock).toHaveBeenCalledWith("/opd");
    expect(revalidatePathMock).toHaveBeenCalledWith("/patients/p-1");
  });

  it("deletes document record and storage object from Supabase", async () => {
    getCurrentUserMock.mockResolvedValue({
      userId: "doc-user-1",
      clinicId: "clinic-1",
      clinicName: "Clinic",
      fullName: "Dr. Rao",
      role: "doctor",
      isDemo: false,
    });

    const path = "clinic-1/patient-uuid-1/file.jpg";
    const removeMock = vi.fn().mockResolvedValue({ data: [{ name: "file.jpg" }], error: null });
    const rpc = vi.fn().mockResolvedValue({ data: path, error: null });
    const clear = vi.fn().mockResolvedValue({ error: null });
    const query = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "doc-uuid-1", patient_id: "patient-uuid-1", storage_path: path }, error: null }) };
    createClientMock.mockResolvedValue({ from: (table: string) => table === "documents" ? { select: () => query } : { delete: () => ({ eq: () => ({ eq: clear }) }) }, rpc, storage: { from: () => ({ remove: removeMock }) } });
    expect(await deleteDocument("doc-uuid-1")).toEqual({ error: null });
    expect(rpc).toHaveBeenCalledWith("delete_document_queued", { p_document_id: "doc-uuid-1" });
    expect(removeMock).toHaveBeenCalledWith([path]); expect(clear).toHaveBeenCalledWith("storage_path", path);
    expect(revalidatePathMock).toHaveBeenCalledWith("/patients/patient-uuid-1");
  });
  it("does not delete storage when transactional row deletion fails", async () => {
    getCurrentUserMock.mockResolvedValue({ role: "doctor", clinicId: "clinic-1", isDemo: false });
    const remove = vi.fn(); const query = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "d", storage_path: "clinic-1/inbox/file.jpg" }, error: null }) };
    createClientMock.mockResolvedValue({ from: () => ({ select: () => query }), rpc: vi.fn().mockResolvedValue({ error: { message: "transaction failed" } }), storage: { from: () => ({ remove }) } });
    expect((await deleteDocument("d")).error).toBe("transaction failed"); expect(remove).not.toHaveBeenCalled();
  });
  it("treats an already-missing storage object as removed and clears the queue", async () => {
    getCurrentUserMock.mockResolvedValue({ role: "doctor", clinicId: "clinic-1", isDemo: false });
    const path = "clinic-1/inbox/file.jpg"; const clear = vi.fn().mockResolvedValue({ error: null });
    const query = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "d", storage_path: path }, error: null }) };
    const storage = { remove: vi.fn().mockResolvedValue({ data: [], error: null }), list: vi.fn().mockResolvedValue({ data: [], error: null }) };
    createClientMock.mockResolvedValue({ from: (table: string) => table === "documents" ? { select: () => query } : { delete: () => ({ eq: () => ({ eq: clear }) }) }, rpc: vi.fn().mockResolvedValue({ data: path, error: null }), storage: { from: () => storage } });
    expect((await deleteDocument("d")).error).toBeNull(); expect(storage.list).toHaveBeenCalledWith("clinic-1/inbox", { search: "file.jpg" }); expect(clear).toHaveBeenCalledWith("storage_path", path);
  });
  it("reports storage failure and retains the cleanup queue", async () => {
    getCurrentUserMock.mockResolvedValue({ role: "doctor", clinicId: "clinic-1", isDemo: false });
    const path = "clinic-1/inbox/file.jpg"; const clear = vi.fn();
    const query = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "d", storage_path: path }, error: null }) };
    createClientMock.mockResolvedValue({ from: (table: string) => table === "documents" ? { select: () => query } : { delete: clear }, rpc: vi.fn().mockResolvedValue({ data: path, error: null }), storage: { from: () => ({ remove: vi.fn().mockResolvedValue({ error: { message: "storage failure" } }) }) } });
    expect((await deleteDocument("d")).error).toContain("storage cleanup is pending"); expect(clear).not.toHaveBeenCalled();
  });
});
