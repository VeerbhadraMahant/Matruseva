"use client";

import dynamic from "next/dynamic";
import { Baby } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { LazyModalButton } from "@/components/LazyModalButton";
import { useT } from "@/lib/i18n/provider";

export interface ClosePregnancyFormProps {
  patient: {
    id: string;
    name: string;
    clinicPatientNo: string | null;
    lmp: string | null;
    edd: string | null;
  };
  todayIso: string;
}

// Modal body (form + confirm step + server action) loads on first open / hover / focus.
const loadModal = () => import("@/components/ClosePregnancyModal");
const ClosePregnancyModal = dynamic(() => loadModal().then((m) => m.ClosePregnancyModal), { ssr: false });

export function ClosePregnancyForm({ patient, todayIso }: ClosePregnancyFormProps) {
  const t = useT();
  return (
    <LazyModalButton
      preload={loadModal}
      Modal={ClosePregnancyModal}
      modalProps={{ patient, todayIso }}
      icon={<Baby size={16} weight="bold" />}
      label={t("patientDetail.closure.button")}
      title={t("patientDetail.closure.buttonTitle")}
      className={`${buttonSecondary} gap-1.5 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-surface-1)]`}
    />
  );
}
