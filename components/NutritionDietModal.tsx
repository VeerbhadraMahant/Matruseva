"use client";

import dynamic from "next/dynamic";
import { BowlFood } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { LazyModalButton } from "@/components/LazyModalButton";
import { useT } from "@/lib/i18n/provider";

// Modal body is loaded on demand (first open / hover / focus) to keep it out of the page's initial JS.
const loadModal = () => import("@/components/NutritionDietModalBody");
const NutritionDietModal = dynamic(() => loadModal().then((m) => m.NutritionDietModal), { ssr: false });

export function NutritionDietButton({ data }: { data: NutritionPatientData }) {
  const t = useT();
  return (
    <LazyModalButton
      preload={loadModal}
      Modal={NutritionDietModal}
      modalProps={{ data }}
      icon={<BowlFood size={15} weight="bold" className="text-[var(--color-primary)]" aria-hidden />}
      label={t("patientDetail.nutrition.button")}
      title={t("patientDetail.nutrition.buttonTitle")}
      className={`${buttonSecondary} gap-1.5`}
    />
  );
}
export interface NutritionPatientData {
  patientId: string;
  patientName: string;
  phone?: string | null;
  gaWeeks?: number | null;
  trimester?: 1 | 2 | 3 | null;
  hb: number | null;
  clinicName?: string;
}
