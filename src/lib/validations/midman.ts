import { z } from "zod";
import { GAME_VALUES } from "@/lib/constants/games";

export const feeTierItemSchema = z
  .object({
    minPesos: z.number().min(0, "Min price cannot be negative.").max(500000),
    maxPesos: z.number().min(0).max(500000).nullable(),
    feeType: z.enum(["FLAT", "PERCENT"]),
    value: z.number().min(0, "Fee cannot be negative.").max(100000),
  })
  .refine((t) => t.maxPesos === null || t.maxPesos >= t.minPesos, {
    message: "Max price must be greater than or equal to min price.",
  })
  .refine((t) => t.feeType !== "PERCENT" || t.value <= 50, {
    message: "Percentage fee cannot exceed 50%.",
  });

export const updateMidmanFeeTiersSchema = z.object({
  tiers: z
    .array(feeTierItemSchema)
    .min(1, "Add at least one pricing tier.")
    .max(10, "Maximum of 10 pricing tiers."),
  swapFeePesos: z.number().min(0, "Swap fee cannot be negative.").max(100000).optional(),
  swapWithCashFeePesos: z.number().min(0, "Swap + add cash fee cannot be negative.").max(100000).optional(),
});

export const paymentMethodItemSchema = z
  .object({
    methodName: z.string().trim().min(2, "Enter payment type (e.g. GCash, MariBank, GoTyme).").max(60),
    accountName: z.string().trim().max(100).optional().default(""),
    accountNumberMasked: z.string().trim().max(120).optional().default(""),
    qrCodeUrl: z.string().url().nullable().optional(),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (m) => Boolean(m.qrCodeUrl) || m.accountNumberMasked.trim().length >= 3,
    { message: "Upload a QR photo or enter a manual payment value/number." },
  );

export const updateMidmanPaymentMethodsSchema = z.object({
  methods: z
    .array(paymentMethodItemSchema)
    .min(1, "Add at least one payment detail.")
    .max(12, "Maximum of 12 payment details."),
});

export const updateMidmanGamesSchema = z.object({
  games: z.array(z.enum(GAME_VALUES)).min(1, "Select at least one game."),
});

export const socialLinkItemSchema = z.object({
  platform: z.string().trim().min(2).max(40),
  url: z.string().trim().url("Enter a valid URL starting with https://").max(300),
  handle: z.string().trim().max(80).optional().default(""),
});

export const updateMidmanSocialsSchema = z.object({
  socials: z.array(socialLinkItemSchema).max(8),
});

export type FeeTierFormItem = z.infer<typeof feeTierItemSchema>;
export type PaymentMethodFormItem = z.infer<typeof paymentMethodItemSchema>;
export type SocialLinkFormItem = z.infer<typeof socialLinkItemSchema>;
