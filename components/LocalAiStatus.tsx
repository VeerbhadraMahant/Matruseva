"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/provider";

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
  const t = useT();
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
      {t("shell.localAi.label")} {status === null ? t("shell.localAi.checking") : status.online
        ? [t("shell.localAi.ollamaOnline"), t(status.llm ? "shell.localAi.llmReady" : "shell.localAi.llmMissing"), t(status.ocr ? "shell.localAi.ocrReady" : "shell.localAi.ocrMissing")].join(" · ")
        : t("shell.localAi.offline")}{" "}
      <button type="button" className="underline" onClick={() => {
        setStatus(null);
        setAttempt((previous) => previous + 1);
      }}>{t("shell.localAi.retry")}</button>
    </div>
  );
}
