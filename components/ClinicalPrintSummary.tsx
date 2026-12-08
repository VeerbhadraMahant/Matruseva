import { ashaContactLabel } from "@/lib/ashaContact";
import type { OnePagePatientReportProps } from "./OnePagePatientReport";
import { formatDate } from "@/lib/format";
import { useT } from "@/lib/i18n/provider";
import { careEventName, careStatusLabel } from "@/lib/clinicalLabels";

/** A bounded clinical handoff, not a substitute for the full patient record. */
export function ClinicalPrintSummary({ patient, visits, careEvents, riskFlags, scans, questionnaire, isDemo }: OnePagePatientReportProps) {
  const t = useT();
  const last = visits[0];
  const show = (v: unknown) => v === null || v === undefined || v === "" ? "—" : String(v);
  const notRecorded = t("postnatalSummary.notRecorded");
  const date = (v: string | null | undefined) => v ? formatDate(v) : "—";
  const due = careEvents.filter(e => e.status === "overdue" || e.status === "due");
  return <article className="clinical-print-summary hidden print:block">
    {isDemo && <strong>{t("reports.print.demo")}</strong>}
    <header><h1>{t("reports.print.title")}</h1><p>{t("reports.print.subtitle", { clinic: show(patient.clinicName) })}</p></header>
    <section><h2>{t("reports.print.sectionPatient")}</h2><dl className="clinical-print-grid">
      <div><dt>{t("reports.print.name")}</dt><dd>{show(patient.name)}</dd></div><div><dt>{t("reports.print.clinicNo")}</dt><dd>{show(patient.clinicPatientNo)}</dd></div>
      <div><dt>{t("reports.print.age")}</dt><dd>{show(patient.age)}</dd></div><div><dt>{t("reports.print.gp")}</dt><dd>{show(patient.gravida)} / {show(patient.para)}</dd></div>
      <div><dt>{t("reports.dossier.bloodGroup")}</dt><dd>{show(patient.bloodGroup)}{patient.rhNegative ? ` · ${t("reports.print.rhNeg")}` : ""}</dd></div><div><dt>{t("reports.print.phone")}</dt><dd>{show(patient.phone)}</dd></div>
      <div><dt>{t("reports.print.lmpEdd")}</dt><dd>{date(patient.lmp)} / {date(patient.edd)}</dd></div><div><dt>{t("reports.print.ga")}</dt><dd>{patient.gaWeeks === null ? "—" : t("reports.print.gaValue", { weeks: patient.gaWeeks, days: show(patient.gaDaysRemainder) })}</dd></div>
    </dl></section>
    <section><h2>{t("reports.print.latestVisit", { date: date(last?.visitDate) })}</h2><dl className="clinical-print-grid">
      <div><dt>{t("reports.dossier.thBp")}</dt><dd>{show(last?.bpSys)} / {show(last?.bpDia)}</dd></div><div><dt>{t("reports.dossier.thHb")}</dt><dd>{show(last?.hb)}</dd></div>
      <div><dt>{t("reports.dossier.thWeight")}</dt><dd>{show(last?.weight)}</dd></div><div><dt>{t("reports.dossier.thFhr")}</dt><dd>{show(last?.fhr)}</dd></div>
      <div><dt>{t("reports.print.fundalCm")}</dt><dd>{show(last?.fundalHeight)}</dd></div><div><dt>{t("reports.print.recordedVisits")}</dt><dd>{t("reports.print.visitsCount", { count: visits.length })}</dd></div>
    </dl><p>{t("reports.print.visitNotes")}</p></section>
    <section><h2>{t("reports.print.alerts")}</h2><p>{riskFlags.length ? riskFlags.join(" · ") : t("reports.print.noAlerts")}</p><p>{t(patient.risk === "on_track" ? "reports.print.followUpOnTrack" : patient.risk === "at_risk" ? "reports.print.followUpAtRisk" : "reports.print.followUpLost")}</p></section>
    <section><h2>{t("reports.print.historyHeading")}</h2><p>{questionnaire ? t("reports.print.history", { delivery: show(questionnaire.previousDeliveryMode), prior: questionnaire.priorComplications?.join(", ") || "—", family: questionnaire.familyComplications?.join(", ") || "—" }) : `— ${notRecorded}`}</p><p>{t("reports.print.historyNote")}</p></section>
    <section><h2>{t("reports.print.diagHeading")}</h2><p>{scans.length ? t("reports.print.diagCount", { count: scans.length }) : t("reports.print.diagNone")}</p><p>{t("reports.print.due", { count: due.length })} {due.slice(0, 3).map(e => `${careEventName(e.name, t)} (${careStatusLabel(e.status, t)})`).join(" · ")}{due.length > 3 ? ` · ${t("reports.print.dueMore", { count: due.length - 3 })}` : ""}</p></section>
    <section><h2>{t("reports.print.coordHeading")}</h2><p>{t("reports.dossier.asha")} {ashaContactLabel(patient.ashaName, patient.ashaPhone, t("reports.asha.notAssigned"))}</p><p>{t("reports.print.coordNote")}</p></section>
  </article>;
}
