"use client";

import { useEffect, useState } from "react";

interface LocalStatus {
  online: boolean;
  llm: boolean;
  ocr: boolean;
}

async function fetchLocalStatus(): Promise<LocalStatus> {
  try {
    const response = await fetch("/api/local-health", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error();
    return await response.json();
  } catch {
    return { online: false, llm: false, ocr: false };
  }
}

export function LocalAiStatus() {
  const [status, setStatus] = useState<LocalStatus | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void fetchLocalStatus().then((result) => {
      if (!cancelled) setStatus(result);
    });
    return () => { cancelled = true; };
  }, [attempt]);

  return (
    <div className="print:hidden px-4 py-1 text-xs text-[var(--color-charcoal)]" role="status">
      Local AI: {status === null ? "checking" : status.online
        ? ["Ollama online", status.llm ? "LLM ready" : "LLM missing", status.ocr ? "OCR ready" : "OCR missing"].join(" · ")
        : "offline — manual entry / local browser OCR"}{" "}
      <button type="button" className="underline" onClick={() => {
        setStatus(null);
        setAttempt((previous) => previous + 1);
      }}>Retry check</button>
    </div>
  );
}
