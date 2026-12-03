import { z } from "zod";

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid("Invalid conversation ID."),
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be 2000 characters or fewer."),
});

export const proposeMidmanSchema = z
  .object({
    conversationId: z.string().uuid("Invalid conversation ID."),
    midmanProfileId: z.string().uuid("Please select a valid midman."),
    transactionType: z.enum(["DIRECT_BUY", "ACCOUNT_SWAP", "SWAP_WITH_CASH"]).default("DIRECT_BUY"),
    agreedPricePesos: z
      .number()
      .min(0, "Price cannot be negative.")
      .max(9_999_999, "Maximum agreed price is ₱9,999,999."),
    proposerRole: z.enum(["BUYER", "SELLER"]),
  })
  .refine(
    (d) => d.transactionType === "ACCOUNT_SWAP" || d.agreedPricePesos >= 50,
    { message: "Minimum agreed amount is ₱50.", path: ["agreedPricePesos"] },
  );

export const respondProposalSchema = z.object({
  proposalId: z.string().uuid("Invalid proposal ID."),
  decision: z.enum(["ACCEPT", "REJECT"]),
});
