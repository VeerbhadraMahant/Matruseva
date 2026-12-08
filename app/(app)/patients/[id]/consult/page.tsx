import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDemoStore } from "@/lib/demo-data";
import { getT } from "@/lib/i18n/server";
import { PageHeader, buttonSecondary, pageBody } from "@/components/ui";
import { ConsultationRecorder } from "@/components/ConsultationRecorder";
import { isConsultationRecordingEnabled } from "@/lib/consultationConfig";

// Server Actions on this page download the transcript and wait on the summary model.
export const maxDuration = 60;

export default async function ConsultPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isConsultationRecordingEnabled()) notFound();
  const [{ id }, me, { t }] = await Promise.all([params, getCurrentUser(), getT()]);

  if (!me.isDemo) notFound();
  const name = getDemoStore().patients.find((p) => p.id === id)?.name;
  if (!name) notFound();

  return (
    <>
      <PageHeader
        title={t("consult.title")}
        meta={name}
        actions={
          <Link href={`/patients/${id}`} className={buttonSecondary}>
            {t("consult.back")}
          </Link>
        }
      />
      <div className={pageBody}>
        <ConsultationRecorder patientId={id} />
      </div>
    </>
  );
}
