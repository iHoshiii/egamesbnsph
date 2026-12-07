import { describe, expect, it } from "vitest";
import { formatRemainingTime, getRoomTimerInfo, HOUR_MS } from "./transaction-timers";
import { serializeSwapFlowState } from "./swap-flow";

describe("transaction timer helpers", () => {
  const base = Date.parse("2026-12-04T00:00:00.000Z");

  it("formats remaining durations cleanly", () => {
    expect(formatRemainingTime(0)).toBe("now");
    expect(formatRemainingTime(45 * 60_000)).toBe("45m");
    expect(formatRemainingTime(2 * HOUR_MS + 15 * 60_000)).toBe("2h 15m");
  });

  it("computes 3-hour pre-payment auto-cancel timer", () => {
    const info = getRoomTimerInfo(
      {
        status: "PAYMENT_PENDING",
        transactionType: "DIRECT_BUY",
        buyerId: "b",
        sellerId: "s",
        buyerApproved: false,
        sellerApproved: false,
        fulfillmentNotes: null,
        surrenderBlocking: false,
        updatedAt: new Date(base).toISOString(),
      },
      base + 2 * HOUR_MS,
    );
    expect(info?.kind).toBe("PREPAY_EXPIRE");
    expect(info?.expired).toBe(false);
    expect(info?.label).toContain("1h");
  });

  it("computes 24-hour payout auto-complete timer from payoutSentAt", () => {
    const notes = JSON.stringify({
      payoutReceiptUrl: "https://example.supabase.co/storage/v1/object/public/chat-images/m/r.png",
      payoutSentAt: new Date(base).toISOString(),
    });
    const info = getRoomTimerInfo(
      {
        status: "FULFILLMENT_PENDING",
        transactionType: "DIRECT_BUY",
        buyerId: "b",
        sellerId: "s",
        buyerApproved: true,
        sellerApproved: true,
        fulfillmentNotes: notes,
        surrenderBlocking: false,
        updatedAt: new Date(base + 5 * HOUR_MS).toISOString(),
      },
      base + 24 * HOUR_MS,
    );
    expect(info?.kind).toBe("PAYOUT_AUTO_COMPLETE");
    expect(info?.expired).toBe(true);
  });

  it("unlocks Midman 24h ghost override on Direct Buy and Swap confirm steps only", () => {
    const swapNotes = serializeSwapFlowState({
      kind: "SWAP_FLOW",
      step: "T1_CONFIRM",
      holdVotes: {},
      trader1Id: "b",
      trader2Id: "s",
      midmanEmail: "mm@test.com",
      trader2Email: null,
    });
    const info = getRoomTimerInfo(
      {
        status: "PAYMENT_VERIFIED",
        transactionType: "SWAP_WITH_CASH",
        buyerId: "b",
        sellerId: "s",
        buyerApproved: false,
        sellerApproved: false,
        fulfillmentNotes: swapNotes,
        surrenderBlocking: false,
        updatedAt: new Date(base).toISOString(),
      },
      base + 25 * HOUR_MS,
    );
    expect(info?.kind).toBe("GHOST_OVERRIDE");
    expect(info?.expired).toBe(true);
  });
});
