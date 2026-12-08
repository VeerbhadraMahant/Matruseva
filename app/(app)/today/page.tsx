import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n/intl";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClinicSnapshot } from "@/lib/snapshot";
import { hasOverdueItems, isAtRisk } from "@/lib/followUp";
import { addDays, trimester } from "@/lib/pregnancy";
import { ClinicAnalyticsSummary } from "@/components/ClinicAnalyticsSummary";
import { HeroCard } from "@/components/today/HeroCard";
import { QuickActions } from "@/components/today/QuickActions";
import { TodayWorklist } from "@/components/today/TodayWorklist";
import { UpcomingDeliveries } from "@/components/today/UpcomingDeliveries";
import { PostnatalDueCard } from "@/components/postnatal/PostnatalDueCard";
import { getClinicPostnatalDue } from "@/lib/postnatalData";
import { toISODate } from "@/lib/today";
import { getDemoContactStats, getDemoDeliveriesThisMonthCount } from "@/lib/demo-data";
import { buildWorklist, upcomingDeliveries } from "./view-model";

export default async function TodayPage() {
  const [me, { rows, today }, { t, locale }, postnatalDue] = await Promise.all([
    getCurrentUser(),
    getClinicSnapshot(),
    getT(),
    getClinicPostnatalDue().catch((err) => {
      unstable_rethrow(err);
      console.error("today: postnatal due card failed to load", err);
      return null;
    }),
  ]);

  const worklist = buildWorklist(rows, today, t, locale);
  const overdueCount = rows.filter((r) => hasOverdueItems(r.overdue.length)).length;
  const atRiskCount = rows.filter((r) => isAtRisk(r.risk)).length;
  const deliveries = upcomingDeliveries(rows, today, locale);

  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);

  let deliveriesThisMonth = 0;
  let contactsAttempted = 0;
  let contactsReached = 0;
  let contactSuccessRate = 0;
  let activityAvailable = true;

  if (isDemo) {
    const cStats = getDemoContactStats();
    contactsAttempted = cStats.total;
    contactsReached = cStats.reached;
    contactSuccessRate = cStats.successRate;
    deliveriesThisMonth = getDemoDeliveriesThisMonthCount();
  } else {
    const supabase = await createClient();
    const since = `${toISODate(addDays(today, -30))}T00:00:00+05:30`;
    const startOfMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
    const [deliveriesResult, attemptedResult, reachedResult] = await Promise.all([
      supabase
        .from("patients")
        .select("*", { count: "exact", head: true })
        .gte("delivery_date", startOfMonth),
      // Last 30 days (IST), real calls only: automated reminders are not contact attempts.
      supabase.from("contact_log").select("*", { count: "exact", head: true })
        .gte("created_at", since).neq("outcome", "automated_reminder"),
      supabase
        .from("contact_log")
        .select("*", { count: "exact", head: true })
        .gte("created_at", since)
        .in("outcome", ["reached", "will_visit"]),
    ]);
    const activityError = deliveriesResult.error ?? attemptedResult.error ?? reachedResult.error;
    if (activityError) {
      console.error("today: clinic activity unavailable", activityError);
      activityAvailable = false;
    } else {
      deliveriesThisMonth = deliveriesResult.count ?? 0;
      contactsAttempted = attemptedResult.count ?? 0;
      contactsReached = reachedResult.count ?? 0;
      contactSuccessRate = contactsAttempted > 0 ? Math.round((contactsReached / contactsAttempted) * 100) : 0;
    }
  }

  const trimesterCounts = {
    t1: rows.filter((r) => r.ga && trimester(r.ga) === 1).length,
    t2: rows.filter((r) => r.ga && trimester(r.ga) === 2).length,
    t3: rows.filter((r) => r.ga && trimester(r.ga) === 3).length,
  };

  const totalActive = rows.length;
  const compliantCount = totalActive - overdueCount;
  const complianceRate = totalActive > 0 ? Math.round((compliantCount / totalActive) * 100) : 0;

  const dateLabel = today.toLocaleDateString(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="pc-scope min-h-dvh px-4 pb-12 pt-6 md:px-8 md:pt-9">
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-pc-muted">{dateLabel}</p>
          <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.02em] md:text-[32px]">
            {t("today.welcome", { name: me.fullName })}
          </h1>
        </header>

        {/* Mobile stacks the dashboard. Desktop places the clinic overview alongside the worklist. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
          <div className="contents lg:flex lg:flex-col lg:gap-5">
            <div className="order-1">
              <TodayWorklist
                days={worklist.days}
                rows={worklist.rows}
                summary={
                  <HeroCard
                    dueToday={worklist.days[0]?.entries.filter((entry) => entry.scheduled).length ?? 0}
                    overdue={overdueCount}
                    atRisk={atRiskCount}
                    totalActive={totalActive}
                  />
                }
              />
            </div>
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-5">
            <div className="order-3">
              <QuickActions />
            </div>
            <div className="order-4">
              {activityAvailable ? <ClinicAnalyticsSummary
                totalActive={totalActive}
                compliantCount={compliantCount}
                complianceRate={complianceRate}
                trimester={trimesterCounts}
                contactsAttempted={contactsAttempted}
                contactsReached={contactsReached}
                contactSuccessRate={contactSuccessRate}
                overdueCount={overdueCount}
                deliveriesThisMonth={deliveriesThisMonth}
              /> : <p role="alert" className="pc-glass rounded-[22px] p-4">{t("today.activityUnavailable")}</p>}
            </div>
            <div className="order-5">
              <UpcomingDeliveries items={deliveries.slice(0, 5)} total={deliveries.length} />
            </div>
            {postnatalDue === null
              ? <p role="alert" className="pc-glass order-6 rounded-[22px] p-4">{t("today.postnatalUnavailable")}</p>
              : <PostnatalDueCard rows={postnatalDue} todayIso={toISODate(today)} />}
          </div>
        </div>
      </div>
    </div>
  );
}
