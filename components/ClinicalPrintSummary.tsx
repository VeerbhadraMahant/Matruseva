import { ashaContactLabel } from "@/lib/ashaContact";
import type { OnePagePatientReportProps } from "./OnePagePatientReport";
import { formatDate } from "@/lib/format";

/** A bounded clinical handoff, not a substitute for the full patient record. */
export function ClinicalPrintSummary({ patient, visits, careEvents, riskFlags, scans, questionnaire, isDemo }: OnePagePatientReportProps) {
  const last = visits[0];
  const show = (v: unknown) => v === null || v === undefined || v === "" ? "—" : String(v);
  const date = (v: string | null | undefined) => v ? formatDate(v) : "—";
  const due = careEvents.filter(e => e.status === "overdue" || e.status === "due");
  return <article className="clinical-print-summary hidden print:block">
    {isDemo && <strong>DEMO — synthetic patient data, not for clinical use</strong>}
    <header><h1>Matru Seva · Clinical summary</h1><p>{show(patient.clinicName)} · Confidential · Verify against full patient record</p></header>
    <section><h2>Patient and pregnancy</h2><dl className="clinical-print-grid">
      <div><dt>Name</dt><dd>{show(patient.name)}</dd></div><div><dt>Clinic record no.</dt><dd>{show(patient.clinicPatientNo)}</dd></div>
      <div><dt>Age</dt><dd>{show(patient.age)}</dd></div><div><dt>G / P</dt><dd>{show(patient.gravida)} / {show(patient.para)}</dd></div>
      <div><dt>Blood group</dt><dd>{show(patient.bloodGroup)}{patient.rhNegative ? " · Rh negative recorded" : ""}</dd></div><div><dt>Phone</dt><dd>{show(patient.phone)}</dd></div>
      <div><dt>LMP / EDD</dt><dd>{date(patient.lmp)} / {date(patient.edd)}</dd></div><div><dt>Gestational age</dt><dd>{patient.gaWeeks === null ? "—" : `${patient.gaWeeks}w ${show(patient.gaDaysRemainder)}d`}</dd></div>
    </dl></section>
    <section><h2>Latest recorded visit · {date(last?.visitDate)}</h2><dl className="clinical-print-grid">
      <div><dt>BP (mmHg)</dt><dd>{show(last?.bpSys)} / {show(last?.bpDia)}</dd></div><div><dt>Hb (g/dL)</dt><dd>{show(last?.hb)}</dd></div>
      <div><dt>Weight (kg)</dt><dd>{show(last?.weight)}</dd></div><div><dt>FHR (bpm)</dt><dd>{show(last?.fhr)}</dd></div>
      <div><dt>Fundal height (cm)</dt><dd>{show(last?.fundalHeight)}</dd></div><div><dt>Recorded visits</dt><dd>{visits.length} · latest shown; review full history</dd></div>
    </dl><p>Detailed visit notes and previous measurements: consult full patient record.</p></section>
    <section><h2>Clinical alerts</h2><p>{riskFlags.length ? riskFlags.join(" · ") : "No recorded alerts — clinical status not established by missing measurements."}</p><p>Follow-up status: {patient.risk === "on_track" ? "On track for recorded follow-up only (not a clinical risk assessment)" : patient.risk === "at_risk" ? "Follow-up at risk" : "Lost to follow-up"}.</p></section>
    <section><h2>Recorded obstetric / family history</h2><p>{questionnaire ? `Previous delivery: ${show(questionnaire.previousDeliveryMode)} · Prior complications: ${questionnaire.priorComplications?.join(", ") || "—"} · Family history: ${questionnaire.familyComplications?.join(", ") || "—"}` : "— Not recorded"}</p><p>Review full intake history, clinician notes, and screening status in patient record.</p></section>
    <section><h2>Diagnostics and care events</h2><p>{scans.length ? `${scans.length} diagnostic entries — inspect full reports and original images.` : "No verified diagnostic summary recorded — consult original patient documents."}</p><p>{due.length} due/overdue event(s). {due.slice(0, 3).map(e => `${e.name} (${e.status})`).join(" · ")}{due.length > 3 ? ` · ${due.length - 3} additional due/overdue events: consult full schedule.` : ""}</p></section>
    <section><h2>Care coordination</h2><p>ASHA: {ashaContactLabel(patient.ashaName, patient.ashaPhone)}</p><p>Clinical review required. This is a concise summary, not a complete chart or a signed prescription.</p></section>
  </article>;
}
