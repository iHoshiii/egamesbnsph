import { Wallet } from "lucide-react";
import { getPaymentBrand } from "@/lib/constants/payment-brands";

interface PaymentBrandLogoProps {
  methodName: string;
  size?: "sm" | "md" | "lg";
}

export function PaymentBrandLogo({ methodName, size = "md" }: PaymentBrandLogoProps) {
  const brand = getPaymentBrand(methodName);
  const boxClass = size === "sm" ? "h-6 min-w-6 px-1.5" : size === "lg" ? "h-9 min-w-9 px-2.5" : "h-8 min-w-8 px-2";
  const imgClass = brand?.isSquare
    ? size === "sm" ? "h-4 w-4 object-contain" : size === "lg" ? "h-7 w-7 object-contain" : "h-6 w-6 object-contain"
    : size === "sm" ? "h-3.5 w-auto max-w-14 object-contain" : size === "lg" ? "h-6 w-auto max-w-28 object-contain" : "h-5 w-auto max-w-20 object-contain";

  if (!brand) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-md bg-muted text-cta ${boxClass}`}>
        <Wallet className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </span>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  const logoImg = <img src={brand.src} alt={brand.alt} className={imgClass} />;

  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-md bg-white shadow-xs ${boxClass}`}>
      {logoImg}
    </span>
  );
}
