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
});

export const paymentMethodItemSchema = z.object({
  methodName: z.string().trim().min(2, "Enter payment method name.").max(60),
  accountName: z.string().trim().min(2, "Enter account name.").max(100),
  accountNumberMasked: z.string().trim().min(4, "Enter account number.").max(60),
  qrCodeUrl: z.string().url().nullable().optional(),
});

export const updateMidmanPaymentMethodsSchema = z.object({
  methods: z
    .array(paymentMethodItemSchema)
    .min(1, "Add at least one payment method.")
    .max(8, "Maximum of 8 payment methods."),
});

export const updateMidmanGamesSchema = z.object({
  games: z.array(z.enum(GAME_VALUES)).min(1, "Select at least one game."),
});

export type FeeTierFormItem = z.infer<typeof feeTierItemSchema>;
export type PaymentMethodFormItem = z.infer<typeof paymentMethodItemSchema>;
