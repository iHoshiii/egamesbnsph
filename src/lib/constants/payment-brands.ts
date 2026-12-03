import type { PaymentBrand } from "@/types/payment";
export type { PaymentBrand };

const BRAND_RULES: Array<{ keywords: string[]; brand: PaymentBrand }> = [
  { keywords: ["gcash", "g-cash", "g cash"], brand: { src: "/payments/gcash.svg", alt: "GCash", includesWordmark: true } },
  { keywords: ["maribank", "mari bank", "seabank", "sea bank"], brand: { src: "/payments/maribank.png", alt: "MariBank", isSquare: true } },
  { keywords: ["gotyme", "go tyme"], brand: { src: "/payments/gotyme.svg", alt: "GoTyme Bank", includesWordmark: true } },
  { keywords: ["maya", "paymaya"], brand: { src: "/payments/maya.svg", alt: "Maya", includesWordmark: true } },
  { keywords: ["bdo"], brand: { src: "/payments/bdo.svg", alt: "BDO", includesWordmark: true } },
  { keywords: ["bpi"], brand: { src: "/payments/bpi.svg", alt: "BPI", includesWordmark: true } },
];

// Match a midman payment method label to its local official brand logo.
export function getPaymentBrand(methodName: string): PaymentBrand | null {
  const normalized = methodName.trim().toLowerCase();
  for (const rule of BRAND_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return rule.brand;
    }
  }
  return null;
}

// Hide duplicate text when the brand SVG already spells the name, keeping any numeric suffix.
export function getPaymentDisplayText(label: string, methodName: string): string | null {
  const brand = getPaymentBrand(methodName);
  if (!brand?.includesWordmark) return label;
  const suffix = label.match(/\s(#?\d+)$/)?.[1];
  return suffix ?? null;
}

const CHANNEL_ORDER = ["gcash", "maribank", "gotyme", "maya", "bdo", "bpi"];

// Group payment channels by brand in fixed order without exposing account numbers.
export function summarizePaymentChannels(methods: { methodName: string }[]): string[] {
  const map = new Map<string, { name: string; count: number; rank: number }>();
  for (const m of methods) {
    const clean = m.methodName.trim();
    const key = clean.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      const idx = CHANNEL_ORDER.findIndex((kw) => key.includes(kw));
      const brand = getPaymentBrand(clean);
      map.set(key, { name: brand?.alt.replace(" Bank", "") ?? clean, count: 1, rank: idx === -1 ? CHANNEL_ORDER.length : idx });
    }
  }
  return [...map.values()]
    .sort((a, b) => a.rank - b.rank)
    .map((g) => (g.count > 1 ? `${g.name} (${g.count})` : g.name));
}

function paymentBrandRank(name: string): number {
  const normalized = name.trim().toLowerCase();
  const idx = CHANNEL_ORDER.findIndex((kw) => normalized.includes(kw));
  return idx === -1 ? CHANNEL_ORDER.length : idx;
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
