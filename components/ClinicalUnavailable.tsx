"use client";
import { useT } from "@/lib/i18n/provider";
export function ClinicalUnavailable({ href }: { href: string }) {
  const t = useT();
  return <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">{t("clinical.unavailable")} <a className="underline print:hidden" href={href}>{t("common.retry")}</a></div>;
}
