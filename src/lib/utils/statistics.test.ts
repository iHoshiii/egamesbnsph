import { describe, expect, it } from "vitest";
import {
  buildChartSeries,
  computeStatsSummary,
  filterEntriesByPeriod,
} from "./statistics";
import type { StatsLedgerEntry } from "@/types/statistics";

const NOW = Date.parse("2026-12-01T12:00:00Z");

const SAMPLE: StatsLedgerEntry[] = [
  { id: "1", transactionId: "t1", type: "SALE", title: "MLBB Mythic", game: "MOBILE_LEGENDS", counterparty: "Buyer A", amountCentavos: 150000, date: "2026-11-30T10:00:00Z" },
  { id: "2", transactionId: "t2", type: "EXPENSE", title: "MLBB Collector", game: "MOBILE_LEGENDS", counterparty: "Seller B", amountCentavos: 100000, date: "2026-11-28T10:00:00Z" },
  { id: "3", transactionId: "t3", type: "MIDMAN_FEE", title: "MLBB Skin Account", game: "MOBILE_LEGENDS", counterparty: "Buyer C & Seller D", amountCentavos: 10000, date: "2026-11-29T10:00:00Z" },
  { id: "4", transactionId: "t4", type: "SALE", title: "Old Listing", game: "MOBILE_LEGENDS", counterparty: "Buyer E", amountCentavos: 50000, date: "2026-08-01T10:00:00Z" },
];

describe("statistics utils", () => {
  it("filters entries by selected time period", () => {
    expect(filterEntriesByPeriod(SAMPLE, "7D", NOW)).toHaveLength(3);
    expect(filterEntriesByPeriod(SAMPLE, "ALL", NOW)).toHaveLength(4);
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
    const recent = filterEntriesByPeriod(SAMPLE, "7D", NOW);
    const series = buildChartSeries(recent, "7D", NOW);
    expect(series).toHaveLength(7);
    const totalSelling = series.reduce((s, p) => s + p.selling, 0);
    const totalExpenses = series.reduce((s, p) => s + p.expenses, 0);
    const totalMidman = series.reduce((s, p) => s + p.midman, 0);
    expect(totalSelling).toBe(150000);
    expect(totalExpenses).toBe(100000);
    expect(totalMidman).toBe(10000);
  });
});
