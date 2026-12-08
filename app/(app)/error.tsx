"use client";
import { useEffect } from "react";
import { useT } from "@/lib/i18n/provider";
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);
  return <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">{t("common.error.pageLoad")} <button onClick={retry} className="underline">{t("common.retry")}</button></div>;
}
