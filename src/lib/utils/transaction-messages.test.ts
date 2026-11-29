import { describe, expect, it } from "vitest";
import { buildPaymentStartMessage } from "./transaction-messages";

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
    expect(msg).toContain("Alice, please send");
    expect(msg).toContain("1,600");
    expect(msg).toContain("1,500 item +");
    expect(msg).toContain("GCash [QR available] (Demo Midman: 0917-555-0199)");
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
    expect(msg).toContain("1,500");
    expect(msg).toContain("deduct the");
    expect(msg).toContain("1,400 to Bob");
    expect(msg).toContain("0917-555-0199");
  });
});
