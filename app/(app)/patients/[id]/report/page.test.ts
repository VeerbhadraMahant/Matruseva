import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PatientReportPage from "./page";

const db = vi.hoisted(() => ({
  read: vi.fn<(table: string) => { data: unknown; error: unknown }>(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); } }));
vi.mock("@/lib/auth", () => ({
  isDemoActive: () => false,
  getCurrentUser: async () => ({ clinicName: "Synthetic clinic", role: "doctor" }),
}));
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key }) }));
// Client components read the catalogue through useT(); render them in English without a provider.
vi.mock("@/lib/i18n/provider", async () => {
  const { makeTranslator } = await import("@/lib/i18n/translate");
  return { useT: () => makeTranslator("en"), useLocale: () => "en" };
});
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from(table: string) {
      const result = Promise.resolve(db.read(table));
      const query = Object.assign(result, {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        maybeSingle: () => query,
      });
      return query;
    },
  }),
}));
vi.mock("@/components/OnePagePatientReport", async () => {
  const { ClinicalPrintSummary } = await import("@/components/ClinicalPrintSummary");
  return { OnePagePatientReport: ClinicalPrintSummary };
});

const patient = {
  id: "synthetic-report-record",
  name: "Synthetic empty chart",
  lmp: null,
  edd: null,
  gravida: null,
  para: null,
  age: null,
  rh_negative: false,
};

async function renderReport() {
  return renderToStaticMarkup(await PatientReportPage({ params: Promise.resolve({ id: patient.id }) }));
}

describe("clinical report page", () => {
  beforeEach(() => {
    db.read.mockReset();
    db.read.mockImplementation((table) => ({
      data: table === "patients" ? patient : table === "patient_followup_risk" ? { risk: "on_track" } : [],
      error: null,
    }));
  });

  it("prints an empty chart without clinical findings, history or contacts", async () => {
    const html = await renderReport();
    expect(html).toContain("Synthetic empty chart");
    expect(html).toContain("No verified diagnostic summary recorded");
    expect(html).toContain("No recorded alerts");
    expect(html).toContain("Not assigned");
    expect(html).not.toContain("10.5");
  });

  it.each(["patients", "care_event_status", "visits", "patient_followup_risk"])(
    "blocks the print summary when %s fails",
    async (failedTable) => {
      const healthyRead = db.read.getMockImplementation()!;
      db.read.mockImplementation((table) => table === failedTable
        ? { data: null, error: { message: "synthetic read failure" } } : healthyRead(table));
      const html = await renderReport();
      expect(html).toContain('role="alert"');
      expect(html).toContain("risk status unavailable");
      expect(html).not.toContain("clinical-print-summary");
      expect(html).not.toContain("On track");
    },
  );

  it("returns the normal missing-record outcome for a successful empty patient lookup", async () => {
    db.read.mockImplementation(() => ({ data: null, error: null }));
    await expect(renderReport()).rejects.toThrow("not found");
  });
});
