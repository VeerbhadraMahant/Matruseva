import { dateAtWeek } from "./pregnancy";

export type CareEventKind = "scan" | "test" | "injection" | "visit";

export interface ScheduleTemplateItem {
  id: string;
  code: string;
  name: string;
  kind: CareEventKind;
  windowStartWeek: number;
  windowEndWeek: number;
  /** e.g. "rh_negative"; null/undefined = applies to everyone */
  condition: string | null;
  isCritical: boolean;
}

export interface PatientForSchedule {
  rhNegative: boolean;
}

export interface GeneratedCareEvent {
  templateItemId: string;
  name: string;
  kind: CareEventKind;
  dueFrom: Date;
  dueTo: Date;
  /**
   * Set when the item's entire window had already closed before the patient
   * was registered (a late booking) — there is nothing to chase, so it is
   * recorded as missed rather than surfaced as "overdue".
   */
  skippedReason: string | null;
}

function itemApplies(item: ScheduleTemplateItem, patient: PatientForSchedule): boolean {
  if (item.condition === "rh_negative") return patient.rhNegative;
  return true;
}

/** Pure: (LMP, clinic template, patient, today) -> the care events to create. */
export function generateSchedule(
  lmp: Date,
  template: ScheduleTemplateItem[],
  patient: PatientForSchedule,
  today: Date
): GeneratedCareEvent[] {
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

  return template
    .filter((item) => itemApplies(item, patient))
    .map((item): GeneratedCareEvent => {
      const dueFrom = dateAtWeek(lmp, item.windowStartWeek);
      const dueTo = dateAtWeek(lmp, item.windowEndWeek);
      const windowAlreadyClosed = dueTo.getTime() < todayUTC;
      return {
        templateItemId: item.id,
        name: item.name,
        kind: item.kind,
        dueFrom,
        dueTo,
        skippedReason: windowAlreadyClosed ? "late_booking" : null,
      };
    });
}
