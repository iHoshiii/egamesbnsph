import { formatPhpFromCentavos } from "./currency";
import {
  calculatePaymentBreakdown,
  type FeePayerValue,
  type SellerFeeModeValue,
  type TransactionTypeValue,
} from "./midman-fee";
import { getTransactionProcessSteps } from "./transaction-process-steps";

export const SYSTEM_MESSAGE_PREFIX = "[SYSTEM] ";

export function isSystemMessage(body: string): boolean {
  return (
    body.startsWith(SYSTEM_MESSAGE_PREFIX) ||
    body.startsWith("Welcome to your transaction room!") ||
    body.startsWith("I have accepted this transaction (")
  );
}

export function stripSystemPrefix(body: string): string {
  return body.startsWith(SYSTEM_MESSAGE_PREFIX) ? body.slice(SYSTEM_MESSAGE_PREFIX.length) : body;
}

export function buildMidmanAcceptedMessage(
  midmanName: string,
  transactionType: TransactionTypeValue = "DIRECT_BUY",
): string {
  return (
    SYSTEM_MESSAGE_PREFIX +
    [
      `@${midmanName} has accepted this transaction. Kindly wait for his/her reply.`,
      "",
      ...getTransactionProcessSteps(transactionType),
      "",
      "If you understand this, you can now click Understand and Continue below to proceed.",
    ].join("\n")
  );
}

export { buildAccountBindingGuideMessage } from "./binding-guide-message";

import type { PaymentMethodSummary } from "@/types/payment";
export type { PaymentMethodSummary };

export function buildPaymentStartMessage(params: {
  buyerName: string;
  sellerName: string;
  itemPriceCentavos: number;
  midmanFeeCentavos: number;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  methods: PaymentMethodSummary[];
}): string {
  const bd = calculatePaymentBreakdown({
    itemPriceCentavos: params.itemPriceCentavos,
    midmanFeeCentavos: params.midmanFeeCentavos,
    feePayer: params.feePayer,
    sellerFeeMode: params.sellerFeeMode,
  });

  const amountLine =
    params.feePayer === "SPLIT" && bd.itemPriceCentavos > 0 && bd.sellerFeeDueCentavos > 0
      ? `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (${formatPhpFromCentavos(bd.itemPriceCentavos)} + ${formatPhpFromCentavos(bd.buyerTotalCentavos - bd.itemPriceCentavos)} half fee). @${params.sellerName}, please send ${formatPhpFromCentavos(bd.sellerFeeDueCentavos)} (your half of the midman fee).`
      : params.feePayer === "SPLIT" && bd.itemPriceCentavos > 0
        ? `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (${formatPhpFromCentavos(bd.itemPriceCentavos)} item + ${formatPhpFromCentavos(bd.buyerTotalCentavos - bd.itemPriceCentavos)} half fee). I will deduct the other half and release ${formatPhpFromCentavos(bd.sellerPayoutCentavos)} to ${params.sellerName}.`
      : params.feePayer === "SPLIT"
        ? `@${params.buyerName} and @${params.sellerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} and ${formatPhpFromCentavos(bd.sellerFeeDueCentavos)} (50/50 split midman fee).`
      : bd.itemPriceCentavos === 0 && params.feePayer === "BUYER"
        ? `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (swap midman fee).`
        : bd.itemPriceCentavos === 0 && params.sellerFeeMode === "PAY_DIRECT"
          ? `@${params.sellerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.sellerFeeDueCentavos)} (swap midman fee).`
          : params.feePayer === "BUYER"
            ? `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (${formatPhpFromCentavos(bd.itemPriceCentavos)} item + ${formatPhpFromCentavos(bd.midmanFeeCentavos)} midman fee).`
            : params.sellerFeeMode === "PAY_DIRECT"
              ? `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (item price). @${params.sellerName}, please send ${formatPhpFromCentavos(bd.sellerFeeDueCentavos)} (midman fee).`
              : `@${params.buyerName}, please choose a payment method below and send ${formatPhpFromCentavos(bd.buyerTotalCentavos)}. I will deduct the ${formatPhpFromCentavos(bd.midmanFeeCentavos)} fee and release ${formatPhpFromCentavos(bd.sellerPayoutCentavos)} to ${params.sellerName}.`;

  return `Transaction started!\n${amountLine}\nUpload your receipt after paying so I can verify it.`;
}

export function buildProposalChatMessage(params: {
  proposerName: string;
  proposerRole: "BUYER" | "SELLER";
  midmanProfileId: string;
  midmanName: string;
  agreedPriceCentavos: number;
  midmanFeeCentavos: number;
  buyerId: string;
  previous?: {
    midmanProfileId: string;
    midmanName: string;
    agreedPriceCentavos: number | null;
    buyerId: string;
  } | null;
}): string {
  const priceText = formatPhpFromCentavos(params.agreedPriceCentavos);
  const feeText = formatPhpFromCentavos(params.midmanFeeCentavos);
  const myRoleLabel = params.proposerRole === "BUYER" ? "Buyer" : "Seller";
  const otherRoleLabel = params.proposerRole === "BUYER" ? "Seller" : "Buyer";

  if (!params.previous) {
    return `${params.proposerName} proposed midman ${params.midmanName} for ${priceText} (Fee: ${feeText}) as ${myRoleLabel}. Click Check above to verify and respond.`;
  }

  const changedMidman = params.previous.midmanProfileId !== params.midmanProfileId;
  const changedPrice = params.previous.agreedPriceCentavos !== params.agreedPriceCentavos;
  const changedRole = params.previous.buyerId !== params.buyerId;
  const changeCount = Number(changedMidman) + Number(changedPrice) + Number(changedRole);

  if (changeCount === 1 && changedRole) {
    return `${params.proposerName} requested to change their role to ${myRoleLabel} (assigning you as ${otherRoleLabel}). Click Check above to confirm or decline.`;
  }
  if (changeCount === 1 && changedMidman) {
    return `${params.proposerName} requested to change the midman from ${params.previous.midmanName} to ${params.midmanName} (Fee: ${feeText}). Click Check above to confirm or decline.`;
  }
  if (changeCount === 1 && changedPrice) {
    const oldPrice = formatPhpFromCentavos(params.previous.agreedPriceCentavos ?? 0);
    return `${params.proposerName} requested to change the price from ${oldPrice} to ${priceText} (Fee: ${feeText}). Click Check above to confirm or decline.`;
  }
  return `${params.proposerName} requested to update the proposal to ${params.midmanName} for ${priceText} (Fee: ${feeText}) as ${myRoleLabel}. Click Check above to confirm or decline.`;
}
