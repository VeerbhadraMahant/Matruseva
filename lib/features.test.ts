import assert from "node:assert/strict";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  closeDemoPregnancy,
  logDemoBatchContacts,
  getDemoSnapshot,
  getDemoPatientDetail,
  getDemoContactStats,
  getDemoContacts,
  getDemoDeliveriesThisMonthCount,
  resetDemoStore,
} from "./demo-data";
import { addDays } from "./pregnancy";
import { todayInClinicTimezone, toISODate } from "./today";

beforeAll(() => resetDemoStore());
afterAll(() => resetDemoStore());

describe("FEATURE 1: Delivery Outcome Recording & Pregnancy Closure", () => {
  it("closes an active pregnancy, records delivery details, and marks open care events as skipped", () => {
    const patientId = "p2-sunita-verma";

    const initial = getDemoPatientDetail(patientId);
    assert(initial);
    expect(initial.patient.status).toBe("active");

    const res = closeDemoPregnancy(patientId, {
      deliveryDate: "2026-10-01",
      deliveryMode: "NVD",
      birthWeightKg: 3.2,
      notes: "Normal delivery",
    });

    expect(res.error).toBeNull();

    const updated = getDemoPatientDetail(patientId);
    assert(updated);
    expect(updated.patient.status).toBe("delivered");
    expect(updated.patient.pregnancy_status).toBe("delivered");
    expect(updated.patient.delivery_date).toBe("2026-10-01");
    expect(updated.patient.delivery_mode).toBe("NVD");
    expect(updated.patient.birth_weight_kg).toBe(3.2);

    // Open care events must be marked skipped
    const openEvents = updated.careEvents.filter((ce) => !ce.completed_at);
    expect(openEvents.every((ce) => ce.status === "skipped")).toBe(true);

    // Patient must be excluded from active snapshot worklist
    const snapshot = getDemoSnapshot();
    const inActive = snapshot.rows.find((r) => r.id === patientId);
    expect(inActive).toBeUndefined();
  });

  it("fails gracefully and idempotently when closing an already-closed pregnancy", () => {
    const patientId = "p2-sunita-verma"; // Closed in previous test
    const res = closeDemoPregnancy(patientId, {
      deliveryDate: "2026-10-01",
      deliveryMode: "LSCS",
      birthWeightKg: 3.15,
    });

    expect(res.error).toBe("This pregnancy has already been closed.");
  });
});

describe("FEATURE 2: Clinic Compliance & Macro Analytics", () => {
  it("calculates trimester counts, contact stats, and deliveries this month accurately", () => {
    const { rows } = getDemoSnapshot();
    expect(rows.length).toBeGreaterThan(0);

    // Delivered patient (closed p2) must not be in active rows
    expect(rows.some((r) => r.id === "p2-sunita-verma")).toBe(false);

    const contactStats = getDemoContactStats();
    expect(contactStats.total).toBeGreaterThan(0);
    expect(contactStats.successRate).toBeGreaterThanOrEqual(0);
    expect(contactStats.successRate).toBeLessThanOrEqual(100);

    // Automated reminders never count as attempts, and only the last 30 days (IST) count.
    const all = getDemoContacts();
    const since = Date.parse(`${toISODate(addDays(todayInClinicTimezone(), -30))}T00:00:00+05:30`);
    const manual = all.filter((c) => c.outcome !== "automated_reminder" && Date.parse(c.createdAt) >= since);
    expect(contactStats.total).toBe(manual.length);
    expect(contactStats.reached).toBe(manual.filter((c) => c.outcome === "reached" || c.outcome === "will_visit").length);

    const deliveriesThisMonth = getDemoDeliveriesThisMonthCount();
    expect(deliveriesThisMonth).toBeGreaterThanOrEqual(0);
  });
});

describe("FEATURE 3: Batch Contact Logging in Call Queue", () => {
  it("logs batch contacts for active patients and skips closed/delivered patients", () => {
    // p3 is active, p2 is delivered/closed
    const batchResult = logDemoBatchContacts(["p3-kavita-patel", "p2-sunita-verma"], "reached", "Batch follow-up");
    expect(batchResult.error).toBeNull();
    expect(batchResult.loggedCount).toBe(1);
    expect(batchResult.skippedCount).toBe(1);
  });

  it("handles empty batch gracefully", () => {
    const batchResult = logDemoBatchContacts([], "no_answer");
    expect(batchResult.error).toBeNull();
    expect(batchResult.loggedCount).toBe(0);
    expect(batchResult.skippedCount).toBe(0);
  });
});
