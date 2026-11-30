export interface PaymentBrand {
  src: string;
  alt: string;
  isSquare?: boolean;
  includesWordmark?: boolean;
}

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
