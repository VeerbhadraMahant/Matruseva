"use client";

import dynamic from "next/dynamic";
import { SpeakerHigh } from "@phosphor-icons/react";
import type { CounselingPatientData } from "@/lib/voiceCounselor";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { LazyModalButton } from "@/components/LazyModalButton";
import { useT } from "@/lib/i18n/provider";

// Modal body is loaded on demand (first open / hover / focus) to keep it out of the page's initial JS.
const loadModal = () => import("@/components/VoiceCounselorModalBody");
const VoiceCounselorModal = dynamic(() => loadModal().then((m) => m.VoiceCounselorModal), { ssr: false });

export function VoiceCounselorButton({
  data,
  variant = "secondary",
  label,
}: VoiceCounselorButtonProps) {
  const t = useT();

  const buttonStyle =
    variant === "primary"
      ? buttonPrimary
      : variant === "subtle"
      ? "inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-colors shadow-xs cursor-pointer"
      : `${buttonSecondary} gap-1.5`;

  return (
    <LazyModalButton
      preload={loadModal}
      Modal={VoiceCounselorModal}
      modalProps={{ data }}
      icon={<SpeakerHigh size={16} weight="bold" className="text-[var(--color-primary)]" aria-hidden />}
      label={label ?? t("patientDetail.counselor.label")}
      title={t("patientDetail.counselor.buttonTitle")}
      className={buttonStyle}
    />
  );
}
export interface VoiceCounselorButtonProps {
  data: CounselingPatientData;
  variant?: "primary" | "secondary" | "subtle";
  label?: string;
}
