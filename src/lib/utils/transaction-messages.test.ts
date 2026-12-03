import { describe, expect, it } from "vitest";
import { canUnsendMessage, isAutomatedMessage, MESSAGE_UNSEND_WINDOW_MS } from "./automated-message";
import { buildPaymentStartMessage, buildProposalChatMessage } from "./transaction-messages";

describe("buildPaymentStartMessage", () => {
  const methods = [
    {
      methodName: "GCash",
      accountName: "Demo Midman",
      accountNumberMasked: "0917-555-0199",
      qrCodeUrl: "https://example.com/gcash-qr.png",
    },
  ];

  it("adds midman fee to total cost when buyer pays", () => {
    const msg = buildPaymentStartMessage({
      buyerName: "Alice",
      sellerName: "Bob",
      itemPriceCentavos: 150000,
      midmanFeeCentavos: 10000,
      feePayer: "BUYER",
      sellerFeeMode: null,
      methods,
    });
    expect(msg).toContain("@Alice, please choose a payment method below and send");
    expect(msg).toContain("1,600");
    expect(msg).toContain("1,500 item +");
    expect(msg).toContain("Upload your receipt");
  });

  it("deducts midman fee from payout when seller pays", () => {
    const msg = buildPaymentStartMessage({
      buyerName: "Alice",
      sellerName: "Bob",
      itemPriceCentavos: 150000,
      midmanFeeCentavos: 10000,
      feePayer: "SELLER",
      sellerFeeMode: "DEDUCT_FROM_PAYMENT",
      methods,
    });
    expect(msg).toContain("@Alice, please choose a payment method below and send");
    expect(msg).toContain("1,500");
    expect(msg).toContain("I will deduct the");
    expect(msg).toContain("1,400 to Bob");
  });

  it("splits fee 50/50 on direct buy (buyer adds half, seller deducts half)", () => {
    const msg = buildPaymentStartMessage({
      buyerName: "Alice",
      sellerName: "Bob",
      itemPriceCentavos: 100000,
      midmanFeeCentavos: 10000,
      feePayer: "SPLIT",
      sellerFeeMode: null,
      methods,
    });
    expect(msg).toContain("@Alice, please choose a payment method below and send");
    expect(msg).toContain("1,050");
    expect(msg).toContain("50 half fee");
    expect(msg).toContain("950 to Bob");
  });
});

describe("buildProposalChatMessage", () => {
  const basePrev = {
    midmanProfileId: "mm-1",
    midmanName: "Demo Midman",
    agreedPriceCentavos: 150000,
    buyerId: "user-1",
  };

  it("describes a role change request clearly", () => {
    const msg = buildProposalChatMessage({
      proposerName: "Demo User 2",
      proposerRole: "BUYER",
      midmanProfileId: "mm-1",
      midmanName: "Demo Midman",
      agreedPriceCentavos: 150000,
      midmanFeeCentavos: 10000,
      buyerId: "user-2",
      previous: basePrev,
    });
    expect(msg).toContain("Demo User 2 requested to change their role to Buyer");
  });

  it("describes a midman change request clearly", () => {
    const msg = buildProposalChatMessage({
      proposerName: "Demo User 2",
      proposerRole: "SELLER",
      midmanProfileId: "mm-2",
      midmanName: "Second Midman",
      agreedPriceCentavos: 150000,
      midmanFeeCentavos: 10000,
      buyerId: "user-1",
      previous: basePrev,
    });
    expect(msg).toContain("change the midman from Demo Midman to Second Midman");
  });

  it("describes a price change request clearly", () => {
    const msg = buildProposalChatMessage({
      proposerName: "Demo User 2",
      proposerRole: "SELLER",
      midmanProfileId: "mm-1",
      midmanName: "Demo Midman",
      agreedPriceCentavos: 140000,
      midmanFeeCentavos: 10000,
      buyerId: "user-1",
      previous: basePrev,
    });
    expect(msg).toContain("change the price from");
    expect(msg).toContain("1,500");
    expect(msg).toContain("1,400");
  });
});

describe("isAutomatedMessage", () => {
  it("flags system and workflow automated messages and allows normal user messages", () => {
    expect(isAutomatedMessage("[SYSTEM] Hello")).toBe(true);
    expect(isAutomatedMessage("Midman verified payment from @Alice.")).toBe(true);
    expect(isAutomatedMessage("Uploaded payment receipt via GCash. Waiting for midman verification.")).toBe(true);
    expect(isAutomatedMessage("Transaction started!\n@Alice, please choose a payment method below.")).toBe(true);
    expect(isAutomatedMessage("Hey bro are you ready?")).toBe(false);
  });

  it("enforces the 15-minute unsend window", () => {
    const base = Date.parse("2026-12-01T12:00:00Z");
    expect(canUnsendMessage(new Date(base), base + MESSAGE_UNSEND_WINDOW_MS)).toBe(true);
    expect(canUnsendMessage(new Date(base), base + MESSAGE_UNSEND_WINDOW_MS + 1)).toBe(false);
  });
});
