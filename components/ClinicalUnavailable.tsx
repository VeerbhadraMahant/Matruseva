import { CLINICAL_UNAVAILABLE } from "@/lib/clinicalRead";
export function ClinicalUnavailable({ href }: { href: string }) {
  return <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">{CLINICAL_UNAVAILABLE} <a className="underline print:hidden" href={href}>Retry</a></div>;
}
