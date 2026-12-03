import { describe, expect, it } from "vitest";
import {
  buildChartSeries,
  computeStatsSummary,
  filterEntriesByPeriod,
} from "./statistics";
import type { StatsLedgerEntry } from "@/types/statistics";

// Wednesday Dec 2, 2026 12:00 local time
const NOW = new Date(2026, 11, 2, 12, 0, 0).getTime();

const SAMPLE: StatsLedgerEntry[] = [
  { id: "1", transactionId: "t1", type: "SALE", title: "MLBB Mythic", game: "MOBILE_LEGENDS", counterparty: "Buyer A", amountCentavos: 150000, date: new Date(2026, 11, 2, 9, 0, 0).toISOString() },
  { id: "2", transactionId: "t2", type: "EXPENSE", title: "MLBB Collector", game: "MOBILE_LEGENDS", counterparty: "Seller B", amountCentavos: 100000, date: new Date(2026, 11, 1, 10, 0, 0).toISOString() },
  { id: "3", transactionId: "t3", type: "MIDMAN_FEE", title: "MLBB Skin Account", game: "MOBILE_LEGENDS", counterparty: "Buyer C & Seller D", amountCentavos: 10000, date: new Date(2026, 10, 30, 10, 0, 0).toISOString() },
  { id: "4", transactionId: "t4", type: "SALE", title: "Old Listing", game: "MOBILE_LEGENDS", counterparty: "Buyer E", amountCentavos: 50000, date: new Date(2026, 7, 1, 10, 0, 0).toISOString() },
];

describe("statistics utils", () => {
  it("filters entries by Today, This Week, This Month, and This Year", () => {
    expect(filterEntriesByPeriod(SAMPLE, "TODAY", NOW)).toHaveLength(1);
    expect(filterEntriesByPeriod(SAMPLE, "WEEK", NOW)).toHaveLength(3);
    expect(filterEntriesByPeriod(SAMPLE, "MONTH", NOW)).toHaveLength(2);
    expect(filterEntriesByPeriod(SAMPLE, "YEAR", NOW)).toHaveLength(4);
  });

  it("computes selling revenue, expenses, midmanship revenue, and net balance", () => {
    const summary = computeStatsSummary(SAMPLE);
    expect(summary.sellingCentavos).toBe(200000);
    expect(summary.sellingCount).toBe(2);
    expect(summary.expensesCentavos).toBe(100000);
    expect(summary.expensesCount).toBe(1);
    expect(summary.midmanCentavos).toBe(10000);
    expect(summary.midmanCount).toBe(1);
    expect(summary.netCentavos).toBe(110000);
  });

  it("buckets entries into timeline series matching total centavos", () => {
    const recent = filterEntriesByPeriod(SAMPLE, "WEEK", NOW);
    const series = buildChartSeries(recent, "WEEK", NOW);
    expect(series).toHaveLength(7);
    expect(series.reduce((s, p) => s + p.selling, 0)).toBe(150000);
    expect(series.reduce((s, p) => s + p.expenses, 0)).toBe(100000);
    expect(series.reduce((s, p) => s + p.midman, 0)).toBe(10000);
  });
});
