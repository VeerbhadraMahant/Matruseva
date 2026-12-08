import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import TodayPage from "./page";

const sources = vi.hoisted(() => ({
  activityError: null as Error | null,
  postnatal: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("@/lib/auth", () => ({
  getCurrentUser: async () => ({ fullName: "Synthetic doctor" }),
  isDemoActive: () => false,
}));
vi.mock("@/lib/snapshot", () => ({
  getClinicSnapshot: async () => ({ rows: [], today: new Date(2026, 11, 7) }),
}));
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("@/lib/postnatalData", () => ({ getClinicPostnatalDue: sources.postnatal }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => {
      const result = Promise.resolve({ count: 0, error: sources.activityError });
      const query = Object.assign(result, { select: () => query, gte: () => query, neq: () => query, in: () => query });
      return query;
    },
  }),
}));
vi.mock("@/components/today/TodayWorklist", () => ({ TodayWorklist: () => "Synthetic worklist" }));
vi.mock("@/components/today/QuickActions", () => ({ QuickActions: () => null }));
vi.mock("@/components/today/UpcomingDeliveries", () => ({ UpcomingDeliveries: () => null }));
vi.mock("@/components/ClinicAnalyticsSummary", () => ({ ClinicAnalyticsSummary: () => "Synthetic counts" }));
vi.mock("@/components/postnatal/PostnatalDueCard", () => ({ PostnatalDueCard: () => "Synthetic postnatal card" }));

beforeEach(() => {
  sources.activityError = null;
  sources.postnatal.mockResolvedValue([]);
});

it("reports failed clinic and postnatal reads while keeping the worklist available", async () => {
  sources.activityError = new Error("Synthetic activity failure");
  sources.postnatal.mockRejectedValue(new Error("Synthetic postnatal failure"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const html = renderToStaticMarkup(await TodayPage());
    expect(html).toContain("Synthetic worklist");
    expect(html).toContain("today.activityUnavailable");
    expect(html).toContain("today.postnatalUnavailable");
    expect(html).not.toContain("Synthetic counts");
    expect(html).not.toContain("Synthetic postnatal card");
  } finally {
    log.mockRestore();
  }
});

it("renders the clinic activity and postnatal sections after successful reads", async () => {
  const html = renderToStaticMarkup(await TodayPage());
  expect(html).toContain("Synthetic counts");
  expect(html).toContain("Synthetic postnatal card");
  expect(html).not.toContain("today.activityUnavailable");
  expect(html).not.toContain("today.postnatalUnavailable");
});
