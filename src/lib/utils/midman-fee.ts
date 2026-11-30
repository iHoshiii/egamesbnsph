import { formatPhpFromCentavos } from "./currency";

export type FeePayerValue = "BUYER" | "SELLER";
export type SellerFeeModeValue = "PAY_DIRECT" | "DEDUCT_FROM_PAYMENT";

export interface FeeTierInput {
  minAmountCentavos: number;
  maxAmountCentavos: number | null;
  flatFeeCentavos: number | null;
  percentBps: number | null;
}

export interface PaymentBreakdown {
  itemPriceCentavos: number;
  midmanFeeCentavos: number;
  buyerTotalCentavos: number;
  sellerFeeDueCentavos: number;
  sellerPayoutCentavos: number;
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

  if (params.feePayer === "BUYER") {
    return {
      itemPriceCentavos: item,
      midmanFeeCentavos: fee,
      buyerTotalCentavos: item + fee,
      sellerFeeDueCentavos: 0,
      sellerPayoutCentavos: item,
    };
  }

  if (params.sellerFeeMode === "PAY_DIRECT") {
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

export function formatFeeTierSummary(tiers: FeeTierInput[]): string {
  if (tiers.length === 0) return "Custom rate";
  const sorted = [...tiers].sort((a, b) => a.minAmountCentavos - b.minAmountCentavos);
  return sorted
    .map((t) => {
      const range =
        t.maxAmountCentavos === null
          ? `${formatPhpFromCentavos(t.minAmountCentavos)}+`
          : `${formatPhpFromCentavos(t.minAmountCentavos)} to ${formatPhpFromCentavos(t.maxAmountCentavos)}`;
      const rate =
        t.percentBps && t.percentBps > 0
          ? `${t.percentBps / 100}%`
          : formatPhpFromCentavos(t.flatFeeCentavos ?? 0);
      return `${range}: ${rate}`;
    })
    .join(" · ");
}

export function formatFeePayerLabel(
  feePayer: FeePayerValue,
  sellerFeeMode?: SellerFeeModeValue | null,
): string {
  if (feePayer === "BUYER") return "Buyer pays fee";
  if (sellerFeeMode === "PAY_DIRECT") return "Seller pays fee directly";
  return "Seller pays fee (deducted from payment)";
}

const PAYMENT_BRAND_ORDER = ["gcash", "maribank", "gotyme", "maya", "bdo", "bpi"];

function paymentBrandRank(name: string): number {
  const normalized = name.trim().toLowerCase();
  const idx = PAYMENT_BRAND_ORDER.findIndex((kw) => normalized.includes(kw));
  return idx === -1 ? PAYMENT_BRAND_ORDER.length : idx;
}

// Group identical payment brands together in fixed order: GCash, MariBank, GoTyme, Maya, BDO, BPI.
export function sortPaymentMethods<T extends { methodName: string }>(methods: T[]): T[] {
  return [...methods].sort((a, b) => paymentBrandRank(a.methodName) - paymentBrandRank(b.methodName));
}

export function formatPaymentMethodLabels(
  methods: { id: string; methodName: string }[],
): Map<string, string> {
  const totals = new Map<string, number>();
  for (const m of methods) {
    const key = m.methodName.trim().toLowerCase();
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  const labels = new Map<string, string>();
  for (const m of methods) {
    const key = m.methodName.trim().toLowerCase();
    const count = totals.get(key) ?? 1;
    const idx = (seen.get(key) ?? 0) + 1;
    seen.set(key, idx);
    labels.set(m.id, count > 1 ? `${m.methodName.trim()} ${idx}` : m.methodName.trim());
  }
  return labels;
}
