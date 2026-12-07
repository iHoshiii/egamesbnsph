import { formatPhpFromCentavos } from "./currency";

import type {
  FeePayerValue,
  FeeTierInput,
  PaymentBreakdown,
  SellerFeeModeValue,
  TransactionTypeValue,
} from "@/types/payment";
export type {
  FeePayerValue,
  FeeTierInput,
  PaymentBreakdown,
  SellerFeeModeValue,
  TransactionTypeValue,
};

export function formatTransactionTypeLabel(type: TransactionTypeValue): string {
  if (type === "ACCOUNT_SWAP") return "Account Swap";
  if (type === "SWAP_WITH_CASH") return "Swap + Add Cash";
  return "Direct Buy";
}

export function calculateTransactionFeeCentavos(params: {
  transactionType: TransactionTypeValue;
  priceCentavos: number;
  tiers: FeeTierInput[];
  swapFeeCentavos: number;
  swapWithCashFeeCentavos?: number;
}): number {
  if (params.transactionType === "ACCOUNT_SWAP") return Math.max(0, params.swapFeeCentavos);
  if (params.transactionType === "SWAP_WITH_CASH") {
    const swapFee = Math.max(0, params.swapFeeCentavos);
    const buyFee = calculateMidmanFeeCentavos(params.priceCentavos, params.tiers);
    return Math.max(buyFee, swapFee + Math.round(buyFee / 2));
  }
  return calculateMidmanFeeCentavos(params.priceCentavos, params.tiers);
}

export function calculateMidmanFeeCentavos(
  priceCentavos: number,
  tiers: FeeTierInput[],
): number {
  if (priceCentavos <= 0 || tiers.length === 0) return 0;

  const sorted = [...tiers].sort((a, b) => a.minAmountCentavos - b.minAmountCentavos);
  const match =
    sorted.find(
      (t) =>
        priceCentavos >= t.minAmountCentavos &&
        (t.maxAmountCentavos === null || priceCentavos <= t.maxAmountCentavos),
    ) ?? sorted[sorted.length - 1];

  if (!match) return 0;
  const pct =
    match.percentBps && match.percentBps > 0
      ? Math.round((priceCentavos * match.percentBps) / 10000)
      : 0;
  const flat = match.flatFeeCentavos && match.flatFeeCentavos > 0 ? match.flatFeeCentavos : 0;

  // When both percentage and flat are set, treat flat as minimum fee
  return pct > 0 ? Math.max(flat, pct) : flat;
}

export function calculatePaymentBreakdown(params: {
  itemPriceCentavos: number;
  midmanFeeCentavos: number;
  feePayer: FeePayerValue;
  sellerFeeMode?: SellerFeeModeValue | null;
}): PaymentBreakdown {
  const item = Math.max(0, params.itemPriceCentavos);
  const fee = Math.max(0, params.midmanFeeCentavos);

  if (params.feePayer === "SPLIT") {
    const buyerShare = Math.ceil(fee / 2);
    const sellerShare = fee - buyerShare;
    const canDeductSellerShare = item > 0 && item >= sellerShare;
    return {
      itemPriceCentavos: item,
      midmanFeeCentavos: fee,
      buyerTotalCentavos: item + buyerShare,
      sellerFeeDueCentavos: canDeductSellerShare ? 0 : sellerShare,
      sellerPayoutCentavos: canDeductSellerShare ? item - sellerShare : item,
    };
  }

  if (params.feePayer === "BUYER") {
    return {
      itemPriceCentavos: item,
      midmanFeeCentavos: fee,
      buyerTotalCentavos: item + fee,
      sellerFeeDueCentavos: 0,
      sellerPayoutCentavos: item,
    };
  }

  if (params.sellerFeeMode === "PAY_DIRECT" || item < fee) {
    return {
      itemPriceCentavos: item,
      midmanFeeCentavos: fee,
      buyerTotalCentavos: item,
      sellerFeeDueCentavos: fee,
      sellerPayoutCentavos: item,
    };
  }

  return {
    itemPriceCentavos: item,
    midmanFeeCentavos: fee,
    buyerTotalCentavos: item,
    sellerFeeDueCentavos: 0,
    sellerPayoutCentavos: Math.max(0, item - fee),
  };
}

export function formatFeeTierLine(t: FeeTierInput): string {
  const minStr = Math.round(t.minAmountCentavos / 100).toLocaleString("en-PH");
  const range =
    t.maxAmountCentavos === null
      ? `${minStr} UP`
      : `${minStr}-${Math.round(t.maxAmountCentavos / 100).toLocaleString("en-PH")}`;
  const rate =
    t.percentBps && t.percentBps > 0
      ? `${t.percentBps / 100}%`
      : formatPhpFromCentavos(t.flatFeeCentavos ?? 0);
  return `${range} = ${rate}`;
}

export function formatFeeTierSummary(tiers: FeeTierInput[]): string {
  if (tiers.length === 0) return "Custom rate";
  return [...tiers]
    .sort((a, b) => a.minAmountCentavos - b.minAmountCentavos)
    .map(formatFeeTierLine)
    .join(" · ");
}

export function formatFeePayerLabel(
  feePayer: FeePayerValue,
  sellerFeeMode?: SellerFeeModeValue | null,
): string {
  if (feePayer === "SPLIT") return "50/50 split fee";
  if (feePayer === "BUYER") return "Buyer pays fee";
  if (sellerFeeMode === "PAY_DIRECT") return "Seller pays fee directly";
  return "Seller pays fee (deducted from payment)";
}

export {
  formatPaymentMethodLabels,
  sortPaymentMethods,
} from "@/lib/constants/payment-brands";
