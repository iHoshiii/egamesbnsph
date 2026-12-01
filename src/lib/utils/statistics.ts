import type {
  StatsChartPoint,
  StatsLedgerEntry,
  StatsPeriod,
  StatsSummary,
} from "@/types/statistics";

const DAY_MS = 86_400_000;

export function getPeriodDays(period: StatsPeriod): number | null {
  if (period === "7D") return 7;
  if (period === "30D") return 30;
  if (period === "90D") return 90;
  return null;
}

export function filterEntriesByPeriod(
  entries: StatsLedgerEntry[],
  period: StatsPeriod,
  nowMs = Date.now(),
): StatsLedgerEntry[] {
  const days = getPeriodDays(period);
  if (!days) return entries;
  const cutoff = nowMs - days * DAY_MS;
  return entries.filter((e) => Date.parse(e.date) >= cutoff);
}

export function computeStatsSummary(entries: StatsLedgerEntry[]): StatsSummary {
  let sellingCentavos = 0;
  let sellingCount = 0;
  let expensesCentavos = 0;
  let expensesCount = 0;
  let midmanCentavos = 0;
  let midmanCount = 0;

  for (const e of entries) {
    if (e.type === "SALE") {
      sellingCentavos += e.amountCentavos;
      sellingCount += 1;
    } else if (e.type === "EXPENSE") {
      expensesCentavos += e.amountCentavos;
      expensesCount += 1;
    } else if (e.type === "MIDMAN_FEE") {
      midmanCentavos += e.amountCentavos;
      midmanCount += 1;
    }
  }

  return {
    sellingCentavos,
    sellingCount,
    expensesCentavos,
    expensesCount,
    midmanCentavos,
    midmanCount,
    netCentavos: sellingCentavos + midmanCentavos - expensesCentavos,
  };
}

function formatBucketLabel(ms: number, monthly: boolean): string {
  const d = new Date(ms);
  return monthly
    ? d.toLocaleDateString("en-PH", { month: "short", year: "2-digit" })
    : d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

export function buildChartSeries(
  entries: StatsLedgerEntry[],
  period: StatsPeriod,
  nowMs = Date.now(),
): StatsChartPoint[] {
  const bucketCount = period === "7D" ? 7 : period === "30D" ? 10 : period === "90D" ? 9 : 6;
  const days = getPeriodDays(period);

  const earliest = entries.reduce((min, e) => {
    const t = Date.parse(e.date);
    return Number.isNaN(t) ? min : Math.min(min, t);
  }, nowMs - 150 * DAY_MS);

  const startMs = days ? nowMs - days * DAY_MS : Math.min(earliest, nowMs - 150 * DAY_MS);
  const span = Math.max(DAY_MS, nowMs - startMs);
  const step = span / bucketCount;
  const monthly = !days || days >= 90;

  const buckets: StatsChartPoint[] = Array.from({ length: bucketCount }, (_, i) => ({
    label: formatBucketLabel(startMs + (i + 1) * step, monthly),
    selling: 0,
    expenses: 0,
    midman: 0,
  }));

  for (const e of entries) {
    const ts = Date.parse(e.date);
    if (Number.isNaN(ts) || ts < startMs) continue;
    const idx = Math.min(bucketCount - 1, Math.max(0, Math.floor((ts - startMs) / step)));
    const bucket = buckets[idx];
    if (!bucket) continue;
    if (e.type === "SALE") bucket.selling += e.amountCentavos;
    else if (e.type === "EXPENSE") bucket.expenses += e.amountCentavos;
    else if (e.type === "MIDMAN_FEE") bucket.midman += e.amountCentavos;
  }

  return buckets;
}

export function buildSmoothAreaPath(
  values: number[],
  maxVal: number,
  width: number,
  height: number,
  padX = 12,
  padY = 14,
): { linePath: string; areaPath: string; coords: { x: number; y: number }[] } {
  const safeMax = Math.max(1, maxVal);
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const coords = values.map((v, i) => ({
    x: padX + (values.length <= 1 ? innerW / 2 : (i / (values.length - 1)) * innerW),
    y: padY + innerH - (v / safeMax) * innerH,
  }));

  if (coords.length === 0) return { linePath: "", areaPath: "", coords: [] };
  let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }

  const baseY = (padY + innerH).toFixed(1);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY} L ${coords[0].x.toFixed(1)} ${baseY} Z`;
  return { linePath, areaPath, coords };
}
