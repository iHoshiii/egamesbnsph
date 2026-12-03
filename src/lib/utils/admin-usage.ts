import { buildTimePeriodWindow, type TimePeriod } from "./time-periods";

export type AdminUsagePeriod = TimePeriod;

export interface AdminUsagePoint {
  label: string;
  activeUsers: number;
  newUsers: number;
  deals: number;
  messages: number;
}

export interface AdminUsageTotals {
  activeUsers: number;
  newUsers: number;
  listingsCreated: number;
  dealsStarted: number;
  dealsCompleted: number;
  midmanEarningsCentavos: number;
  messagesSent: number;
}

export interface AdminUsagePeriodStats extends AdminUsageTotals {
  previous: AdminUsageTotals;
  series: AdminUsagePoint[];
}

export type AdminUsageStatsMap = Record<AdminUsagePeriod, AdminUsagePeriodStats>;

export interface RawAdminUsageEvents {
  users: { id: string; createdAt: Date }[];
  listings: { sellerId: string; createdAt: Date }[];
  transactions: {
    buyerId: string;
    sellerId: string;
    status: string;
    midmanFeeCentavos?: number | null;
    completedAt?: Date | null;
    createdAt: Date;
  }[];
  messages: { senderId: string; createdAt: Date }[];
}

function summarizeRange(events: RawAdminUsageEvents, startMs: number, endMs: number): AdminUsageTotals {
  const inRange = (ms: number) => ms >= startMs && ms < endMs;
  const activeSet = new Set<string>();
  let newUsers = 0;
  let listingsCreated = 0;
  let dealsStarted = 0;
  let dealsCompleted = 0;
  let midmanEarningsCentavos = 0;
  let messagesSent = 0;

  for (const u of events.users) {
    if (!inRange(u.createdAt.getTime())) continue;
    newUsers++;
    activeSet.add(u.id);
  }
  for (const l of events.listings) {
    if (!inRange(l.createdAt.getTime())) continue;
    listingsCreated++;
    activeSet.add(l.sellerId);
  }
  for (const t of events.transactions) {
    if (inRange(t.createdAt.getTime())) {
      dealsStarted++;
      activeSet.add(t.buyerId);
      activeSet.add(t.sellerId);
    }
    if (t.status === "COMPLETED" && inRange((t.completedAt ?? t.createdAt).getTime())) {
      dealsCompleted++;
      midmanEarningsCentavos += t.midmanFeeCentavos ?? 0;
    }
  }
  for (const m of events.messages) {
    if (!inRange(m.createdAt.getTime())) continue;
    messagesSent++;
    activeSet.add(m.senderId);
  }
  return {
    activeUsers: activeSet.size,
    newUsers,
    listingsCreated,
    dealsStarted,
    dealsCompleted,
    midmanEarningsCentavos,
    messagesSent,
  };
}

function computePeriod(events: RawAdminUsageEvents, period: AdminUsagePeriod, now: Date): AdminUsagePeriodStats {
  const { startMs, endMs, prevStartMs, prevEndMs, buckets } = buildTimePeriodWindow(period, now);
  const current = summarizeRange(events, startMs, endMs);
  const previous = summarizeRange(events, prevStartMs, prevEndMs);

  const bucketActive = buckets.map(() => new Set<string>());
  const series: AdminUsagePoint[] = buckets.map((b) => ({
    label: b.label,
    activeUsers: 0,
    newUsers: 0,
    deals: 0,
    messages: 0,
  }));

  const findIdx = (ms: number) => buckets.findIndex((b) => ms >= b.startMs && ms < b.endMs);

  for (const u of events.users) {
    const idx = findIdx(u.createdAt.getTime());
    if (idx < 0) continue;
    series[idx].newUsers++;
    bucketActive[idx].add(u.id);
  }
  for (const l of events.listings) {
    const idx = findIdx(l.createdAt.getTime());
    if (idx >= 0) bucketActive[idx].add(l.sellerId);
  }
  for (const t of events.transactions) {
    const idx = findIdx(t.createdAt.getTime());
    if (idx < 0) continue;
    series[idx].deals++;
    bucketActive[idx].add(t.buyerId);
    bucketActive[idx].add(t.sellerId);
  }
  for (const m of events.messages) {
    const idx = findIdx(m.createdAt.getTime());
    if (idx < 0) continue;
    series[idx].messages++;
    bucketActive[idx].add(m.senderId);
  }
  series.forEach((pt, i) => { pt.activeUsers = bucketActive[i].size; });

  return { ...current, previous, series };
}

export function buildAdminUsageStats(events: RawAdminUsageEvents, now = new Date()): AdminUsageStatsMap {
  return {
    TODAY: computePeriod(events, "TODAY", now),
    WEEK: computePeriod(events, "WEEK", now),
    MONTH: computePeriod(events, "MONTH", now),
    YEAR: computePeriod(events, "YEAR", now),
  };
}
