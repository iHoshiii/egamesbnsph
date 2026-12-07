import { z } from "zod";

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_RECEIPT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const submitPaymentSchema = z.object({
  transactionId: z.string().uuid(),
  purpose: z.enum(["ESCROW", "SELLER_FEE"]).default("ESCROW"),
  paymentMethodLabel: z.string().trim().min(1, "Select a payment method.").max(120),
  amountPesos: z.number().min(1).max(12_000_000),
  referenceNumber: z.string().trim().max(120).optional().default(""),
  storagePath: z.string().min(1),
  mimeType: z.enum(ALLOWED_RECEIPT_TYPES),
  fileSizeBytes: z.number().int().positive().max(MAX_RECEIPT_BYTES),
});

export const verifyPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  decision: z.enum(["VERIFIED", "REJECTED"]),
  notes: z.string().trim().max(1000).optional(),
});

export const stopTransactionSchema = z.object({
  transactionId: z.string().uuid(),
  outcome: z.enum(["SCAM", "CANCELLED"]),
  suspectedUserId: z.string().uuid().optional(),
  note: z
    .string()
    .trim()
    .min(10, "Please explain the reason for stopping this transaction (at least 10 characters).")
    .max(500),
  proofUrl: z.string().url().optional(),
});
