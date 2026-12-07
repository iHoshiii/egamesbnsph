import { describe, expect, it } from "vitest";
import {
  calculateMidmanFeeCentavos,
  calculatePaymentBreakdown,
  calculateTransactionFeeCentavos,
  formatFeeTierSummary,
  type FeeTierInput,
} from "./midman-fee";

const SAMPLE_TIERS: FeeTierInput[] = [
  { minAmountCentavos: 0, maxAmountCentavos: 100000, flatFeeCentavos: 5000, percentBps: null },
  { minAmountCentavos: 100100, maxAmountCentavos: 500000, flatFeeCentavos: 10000, percentBps: null },
  { minAmountCentavos: 500100, maxAmountCentavos: null, flatFeeCentavos: null, percentBps: 300 },
];

describe("midman fee calculator", () => {
  it("picks the right tier for flat and percentage rates", () => {
    expect(calculateMidmanFeeCentavos(100000, SAMPLE_TIERS)).toBe(5000);
    expect(calculateMidmanFeeCentavos(250000, SAMPLE_TIERS)).toBe(10000);
    expect(calculateMidmanFeeCentavos(1000000, SAMPLE_TIERS)).toBe(30000);
  });

  it("computes buyer-pays total as item + fee", () => {
    const res = calculatePaymentBreakdown({
      itemPriceCentavos: 100000,
      midmanFeeCentavos: 5000,
      feePayer: "BUYER",
    });
    expect(res.buyerTotalCentavos).toBe(105000);
    expect(res.sellerFeeDueCentavos).toBe(0);
    expect(res.sellerPayoutCentavos).toBe(100000);
  });

  it("computes seller pay-direct vs deduct-from-payment correctly", () => {
    const direct = calculatePaymentBreakdown({
      itemPriceCentavos: 100000,
      midmanFeeCentavos: 5000,
      feePayer: "SELLER",
      sellerFeeMode: "PAY_DIRECT",
    });
    expect(direct.buyerTotalCentavos).toBe(100000);
    expect(direct.sellerFeeDueCentavos).toBe(5000);
    expect(direct.sellerPayoutCentavos).toBe(100000);

    const deduct = calculatePaymentBreakdown({
      itemPriceCentavos: 100000,
      midmanFeeCentavos: 5000,
      feePayer: "SELLER",
      sellerFeeMode: "DEDUCT_FROM_PAYMENT",
    });
    expect(deduct.buyerTotalCentavos).toBe(100000);
    expect(deduct.sellerFeeDueCentavos).toBe(0);
    expect(deduct.sellerPayoutCentavos).toBe(95000);
  });

  it("computes 50/50 split for direct buy and account swap", () => {
    const directBuySplit = calculatePaymentBreakdown({
      itemPriceCentavos: 100000,
      midmanFeeCentavos: 10000,
      feePayer: "SPLIT",
    });
    expect(directBuySplit.buyerTotalCentavos).toBe(105000);
    expect(directBuySplit.sellerFeeDueCentavos).toBe(0);
    expect(directBuySplit.sellerPayoutCentavos).toBe(95000);

    const swapSplit = calculatePaymentBreakdown({
      itemPriceCentavos: 0,
      midmanFeeCentavos: 10000,
      feePayer: "SPLIT",
    });
    expect(swapSplit.buyerTotalCentavos).toBe(5000);
    expect(swapSplit.sellerFeeDueCentavos).toBe(5000);
    expect(swapSplit.sellerPayoutCentavos).toBe(0);
  });

  it("forces direct seller fee payment when add cash is smaller than fee or half fee", () => {
    const smallAddSeller = calculatePaymentBreakdown({
      itemPriceCentavos: 10000,
      midmanFeeCentavos: 17500,
      feePayer: "SELLER",
      sellerFeeMode: "DEDUCT_FROM_PAYMENT",
    });
    expect(smallAddSeller.buyerTotalCentavos).toBe(10000);
    expect(smallAddSeller.sellerFeeDueCentavos).toBe(17500);
    expect(smallAddSeller.sellerPayoutCentavos).toBe(10000);

    const smallAddSplit = calculatePaymentBreakdown({
      itemPriceCentavos: 5000,
      midmanFeeCentavos: 17500,
      feePayer: "SPLIT",
    });
    expect(smallAddSplit.buyerTotalCentavos).toBe(13750);
    expect(smallAddSplit.sellerFeeDueCentavos).toBe(8750);
    expect(smallAddSplit.sellerPayoutCentavos).toBe(5000);
  });

  it("calculates Swap + Add Cash fee as swapping fee plus 50% buying fee with buying fee floor", () => {
    expect(
      calculateTransactionFeeCentavos({
        transactionType: "SWAP_WITH_CASH",
        priceCentavos: 50000,
        tiers: SAMPLE_TIERS,
        swapFeeCentavos: 10000,
      }),
    ).toBe(12500);

    expect(
      calculateTransactionFeeCentavos({
        transactionType: "SWAP_WITH_CASH",
        priceCentavos: 2000000,
        tiers: SAMPLE_TIERS,
        swapFeeCentavos: 10000,
      }),
    ).toBe(60000);
  });

  it("formats readable tier summaries", () => {
    expect(formatFeeTierSummary(SAMPLE_TIERS)).toContain("3%");
  });
});
