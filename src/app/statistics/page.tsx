import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { getUserStatistics } from "@/services/statistics.service";
import { StatisticsClient } from "@/components/statistics/statistics-client";

async function StatisticsContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/statistics");

  const isAdmin = user.roles.some((r) => r.role === "ADMIN");
  const midmanProfile = await getMidmanProfileByUserId(user.id);
  const data = await getUserStatistics(user.id, {
    isAdmin,
    midmanProfileId: midmanProfile?.id ?? null,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <StatisticsClient data={data} />
    </div>
  );
}

export default function StatisticsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-12 w-56 animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-32 animate-pulse rounded-xl bg-muted" />
            <div className="h-32 animate-pulse rounded-xl bg-muted" />
            <div className="h-32 animate-pulse rounded-xl bg-muted" />
            <div className="h-32 animate-pulse rounded-xl bg-muted" />
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <StatisticsContent />
    </Suspense>
  );
}
