import { describe, expect, it } from "vitest";
import { buildMidmanEarningsCsv, computeMidmanEarningsBreakdown } from "./midman-earnings";

describe("midman earnings breakdown and CSV export", () => {
  it("computes fee categories, 10% platform deduction, and net revenue", () => {
    const res = computeMidmanEarningsBreakdown([
      { transactionType: "DIRECT_BUY", feeCentavos: 10000 },
      { transactionType: "ACCOUNT_SWAP", feeCentavos: 20000 },
      { transactionType: "SWAP_WITH_CASH", feeCentavos: 30000 },
    ]);

    expect(res.directBuyCentavos).toBe(10000);
    expect(res.accountSwapCentavos).toBe(20000);
    expect(res.swapWithCashCentavos).toBe(30000);
    expect(res.otherCentavos).toBe(0);
    expect(res.totalCentavos).toBe(60000);
    expect(res.platformDeductionCentavos).toBe(6000);
    expect(res.netRevenueCentavos).toBe(54000);
  });

  it("generates CSV with all fee rows and optional per-midman rows", () => {
    const breakdown = computeMidmanEarningsBreakdown([
      { transactionType: "DIRECT_BUY", feeCentavos: 15000 },
    ]);
    const csv = buildMidmanEarningsCsv(breakdown, "All Midmen", [
      { displayName: "Demo Midman", username: "demo_midman", completedCount: 3, earningsCentavos: 15000 },
    ]);
    expect(csv).toContain("Direct Buying Fee");
    expect(csv).toContain("Swapping Fee");
    expect(csv).toContain("Swapping + Add Fee");
    expect(csv).toContain("Platform Deduction (10%)");
    expect(csv).toContain("Revenue");
    expect(csv).toContain("Demo Midman,@demo_midman,3");
  });
});
