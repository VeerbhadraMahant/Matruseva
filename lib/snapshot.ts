import "server-only";
import { CLINICAL_UNAVAILABLE, clinicalReadUnavailable } from "@/lib/clinicalRead";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { gestationalAge, type GestationalAge } from "@/lib/pregnancy";
import { todayInClinicTimezone, toISODate, WORKLIST_DAYS } from "@/lib/today";
import { parseLocalDate, daysBetween } from "@/lib/format";
import type { ObstetricQuestionnaireData } from "@/lib/obstetricQuestionnaire";
import { patientFlags, vitalsFlags, sortFlags, type ClinicalFlag } from "@/lib/clinical";
import type { CareEventStatus, FollowUpRisk } from "@/lib/supabase/enums";
import { isDemoActive } from "@/lib/auth";
import { getDemoSnapshot } from "@/lib/demo-data";
import { readAllPages } from "@/lib/paging";

export interface OpenEvent {
  id: string;
  name: string;
  kind: string;
  dueFrom: string;
  dueTo: string;
  status: Extract<CareEventStatus, "due" | "overdue" | "upcoming">;
}

export interface LatestVisit {
  visitDate: string;
  bpSys: number | null;
  bpDia: number | null;
  hb: number | null;
  fhr: number | null;
  nextVisitDate: string | null;
}

export interface PatientRow {
  id: string;
  name: string;
  phone: string | null;
  clinicNo: string | null;
  age: number | null;
  gravida: number | null;
  para: number | null;
  rhNegative: boolean;
  lmp: string | null;
  edd: string | null;
  ga: GestationalAge | null;
  risk: FollowUpRisk;
  noAnswerStreak: number;
  nextVisitDate: string | null;
  latestVisit: LatestVisit | null;
  overdue: OpenEvent[];
  due: OpenEvent[];
  upcoming: OpenEvent[];
  flags: ClinicalFlag[];
  createdAt: string | null;
}

function eddIso(lmp: string): string {
  const d = parseLocalDate(lmp);
  return toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 280));
}

/**
 * Fetch the worklist datasets in parallel and share them across the page.
 * RLS scopes every page of each dataset to the caller's clinic.
 */
export const getClinicSnapshot = cache(async () => {
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  if (isDemo) {
    return getDemoSnapshot();
  }

  const supabase = await createClient();
  const today = todayInClinicTimezone();
  const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + WORKLIST_DAYS - 1);

  const logRead = (dataset: string) => (error: unknown): never => { console.error(`snapshot: ${dataset} read failed`, error); throw error; };
  const [patients, events, risks, visits] = await Promise.all([
    readAllPages((after, size) => {
      const query = supabase.from("patients")
        .select("id, name, phone, clinic_patient_no, age, gravida, para, rh_negative, blood_group, lmp, edd, created_at, obstetric_questionnaire")
        .eq("status", "active").order("id").limit(size);
      return after === null ? query : query.gt("id", after);
    }, (row) => row.id).catch(logRead("patients")),
    readAllPages((after, size) => {
      const query = supabase.from("care_event_status")
        .select("id, patient_id, name, kind, due_from, due_to, status")
        .or(`status.in.(due,overdue),and(status.eq.upcoming,due_to.lte.${toISODate(weekEnd)})`)
        .order("id").limit(size);
      return after === null ? query : query.gt("id", after);
    }, (row) => row.id).catch(logRead("care_event_status")),
    readAllPages((after, size) => {
      const query = supabase.from("patient_followup_risk").select("patient_id, risk, next_visit_date, no_answer_streak")
        .order("patient_id").limit(size);
      return after === null ? query : query.gt("patient_id", after);
    }, (row) => row.patient_id).catch(logRead("patient_followup_risk")),
    readAllPages((after, size) => {
      const query = supabase.from("latest_visits").select("patient_id, visit_date, bp_sys, bp_dia, hb, fhr, next_visit_date")
        .order("patient_id").limit(size);
      return after === null ? query : query.gt("patient_id", after);
    }, (row) => row.patient_id).catch(logRead("latest_visits")),
  ]).catch(() => { throw new Error(CLINICAL_UNAVAILABLE); });

  const riskBy = new Map(risks.map((r) => [r.patient_id, r]));
  const latestVisitBy = new Map<string, LatestVisit>();
  for (const v of visits) {
    if (!v.patient_id || !v.visit_date) continue;
    latestVisitBy.set(v.patient_id, {
      visitDate: v.visit_date,
      bpSys: v.bp_sys,
      bpDia: v.bp_dia,
      hb: v.hb,
      fhr: v.fhr,
      nextVisitDate: v.next_visit_date,
    });
  }
  const eventsBy = new Map<string, OpenEvent[]>();
  events.sort((a, b) => (a.due_to ?? "").localeCompare(b.due_to ?? ""));
  for (const e of events) {
    if (!e.patient_id || !e.id) continue;
    const list = eventsBy.get(e.patient_id) ?? [];
    list.push({
      id: e.id,
      name: e.name!,
      kind: e.kind!,
      dueFrom: e.due_from!,
      dueTo: e.due_to!,
      status: e.status as OpenEvent["status"],
    });
    eventsBy.set(e.patient_id, list);
  }

  patients.sort((a, b) => a.name.localeCompare(b.name));
  const rows: PatientRow[] = patients.map((p) => {
    const ga = p.lmp ? gestationalAge(parseLocalDate(p.lmp), today) : null;
    const risk = riskBy.get(p.id);
    if (!risk || clinicalReadUnavailable([], risk.risk)) throw new Error(CLINICAL_UNAVAILABLE);
    const latestVisit = latestVisitBy.get(p.id) ?? null;
    const open = eventsBy.get(p.id) ?? [];
    return {
      id: p.id,
      name: p.name,
      phone: p.phone,
      clinicNo: p.clinic_patient_no,
      age: p.age,
      gravida: p.gravida,
      para: p.para,
      rhNegative: p.rh_negative,
      lmp: p.lmp,
      edd: p.edd ?? (p.lmp ? eddIso(p.lmp) : null),
      ga,
      risk: risk.risk as FollowUpRisk,
      noAnswerStreak: risk?.no_answer_streak ?? 0,
      nextVisitDate: risk?.next_visit_date ?? null,
      latestVisit,
      overdue: open.filter((e) => e.status === "overdue"),
      due: open.filter((e) => e.status === "due"),
      upcoming: open.filter((e) => e.status === "upcoming"),
      createdAt: p.created_at ?? null,
      flags: sortFlags([
        ...(latestVisit ? vitalsFlags(latestVisit) : []),
        ...patientFlags({ age: p.age, gravida: p.gravida, rhNegative: p.rh_negative, bloodGroup: p.blood_group, gaWeeks: ga?.weeks ?? null, questionnaire: p.obstetric_questionnaire as ObstetricQuestionnaireData | null }),
      ]),
    };
  });

  return { rows, today, todayIso: toISODate(today) };
});

/** Days the oldest open overdue item has been overdue (0 if none). */
export function daysOverdue(row: PatientRow, today: Date): number {
  if (row.overdue.length === 0) return 0;
  return Math.max(...row.overdue.map((e) => daysBetween(parseLocalDate(e.dueTo), today)));
}

/** Lower sorts first: lost, then critical clinical flags, then most overdue, then at-risk. */
export function followUpPriority(row: PatientRow, today: Date): number {
  if (row.risk === "lost") return 0;
  if (row.flags.some((f) => f.severity === "critical")) return 1;
  if (row.overdue.length > 0) return 2 - Math.min(daysOverdue(row, today), 999) / 1000;
  return 3;
}
