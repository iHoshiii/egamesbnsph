import { describe, expect, it } from "vitest";
import {
  MAX_RECEIPT_BYTES,
  stopTransactionSchema,
  submitPaymentSchema,
  verifyPaymentSchema,
} from "./transaction";

describe("transaction and payment schemas", () => {
  const validId = "11111111-1111-4111-8111-111111111101";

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

  it("requires a clear reason on midman stop transaction payloads", () => {
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "SCAM",
        suspectedUserId: validId,
        note: "Fake receipt uploaded by buyer.",
      }).success,
    ).toBe(true);
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "CANCELLED",
        note: "",
      }).success,
    ).toBe(false);
    expect(
      stopTransactionSchema.safeParse({
        transactionId: validId,
        outcome: "CANCELLED",
        note: "Buyer backed out after fee vote.",
        proofUrl: "https://example.supabase.co/storage/v1/object/public/chat-images/u1/proof.png",
      }).success,
    ).toBe(true);
  });
});
