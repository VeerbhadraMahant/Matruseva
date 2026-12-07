"use client";

import dynamic from "next/dynamic";
import { QrCode } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { LazyModalButton } from "@/components/LazyModalButton";
import { useT } from "@/lib/i18n/provider";

// Modal body is loaded on demand (first open / hover / focus) to keep it out of the page's initial JS.
const loadModal = () => import("@/components/MotherHealthCardBody");
const MotherHealthCardModal = dynamic(() => loadModal().then((m) => m.MotherHealthCardModal), { ssr: false });

export function MotherHealthCardButton({ patient }: { patient: MotherCardData }) {
  const t = useT();
  return (
    <LazyModalButton
      preload={loadModal}
      Modal={MotherHealthCardModal}
      modalProps={{ patient }}
      icon={<QrCode size={16} weight="bold" className="text-[var(--color-primary)]" aria-hidden />}
      label={t("patients.card.button")}
      title={t("patients.card.buttonTitle")}
      className={`${buttonSecondary} gap-1.5`}
    />
  );
}
export interface MotherCardData {
  id: string;
  name: string;
  clinicPatientNo?: string | null;
  age?: number | null;
  phone?: string | null;
  altPhone?: string | null;
  bloodGroup?: string | null;
  rhNegative?: boolean;
  edd?: string | null;
  gaLabel?: string | null;
  gravida?: number | null;
  para?: number | null;
  clinicName?: string;
}
