"use client";
import { CLINICAL_UNAVAILABLE } from "@/lib/clinicalRead";
export default function AppError({ reset }: { reset: () => void }) {
  return <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">{CLINICAL_UNAVAILABLE} <button onClick={reset} className="underline">Retry</button></div>;
}
