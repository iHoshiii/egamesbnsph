import { describe, expect, it } from "vitest";
import {
  MAX_RECEIPT_BYTES,
  setTermsSchema,
  stopTransactionSchema,
  submitPaymentSchema,
  verifyPaymentSchema,
} from "./transaction";

describe("transaction and payment schemas", () => {
  const validId = "11111111-1111-4111-8111-111111111101";

  it("validates transaction terms", () => {
    expect(
      setTermsSchema.safeParse({
        transactionId: validId,
        agreedAmountPesos: 2500,
        midmanFeePesos: 50,
        termsNotes: "Buyer pays fee, handoff after verification.",
      }).success,
    ).toBe(true);
  });

  it("rejects oversized payment receipts", () => {
    expect(
      submitPaymentSchema.safeParse({
        transactionId: validId,
        purpose: "ESCROW",
        paymentMethodLabel: "GCash (Demo Midman)",
        amountPesos: 2550,
        referenceNumber: "GC123456",
        storagePath: "u/r.png",
        mimeType: "image/png",
        fileSizeBytes: MAX_RECEIPT_BYTES + 1,
      }).success,
    ).toBe(false);
    expect(
      submitPaymentSchema.safeParse({
        transactionId: validId,
        purpose: "SELLER_FEE",
        paymentMethodLabel: "GCash (Demo Midman)",
        amountPesos: 50,
        referenceNumber: "GC123456",
        storagePath: "u/r.png",
        mimeType: "image/png",
        fileSizeBytes: 1024,
      }).success,
    ).toBe(true);
  });

  it("validates payment verification decisions", () => {
    expect(
      verifyPaymentSchema.safeParse({ paymentId: validId, decision: "VERIFIED" }).success,
    ).toBe(true);
    expect(
      verifyPaymentSchema.safeParse({ paymentId: validId, decision: "PENDING" }).success,
    ).toBe(false);
  });

  it("validates midman stop transaction payloads", () => {
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "SCAM",
        suspectedUserId: validId,
        note: "Fake receipt uploaded.",
      }).success,
    ).toBe(true);
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "CANCELLED",
        note: "",
      }).success,
    ).toBe(true);
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "INVALID",
      }).success,
    ).toBe(false);
  });
});
