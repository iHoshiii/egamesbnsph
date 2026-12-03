import { Globe } from "lucide-react";
import { getSocialBrand } from "@/lib/constants/social-brands";

export function SocialBrandIcon({ platform, size = "sm" }: { platform: string; size?: "sm" | "md" }) {
  const brand = getSocialBrand(platform);
  const dim = size === "md" ? "h-5 w-5" : "h-4 w-4";
  if (!brand) return <Globe className={`${dim} shrink-0 text-muted-foreground`} />;
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={brand.src} alt={brand.label} className={`${dim} shrink-0 rounded-sm object-contain`} />;
  return img;
}
