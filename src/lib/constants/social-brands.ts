import type { SocialPlatformOption } from "@/types/profile";
export type { SocialPlatformOption };

export const SOCIAL_PLATFORMS: SocialPlatformOption[] = [
  { platform: "Facebook", label: "Facebook", src: "/socials/facebook.svg", placeholder: "https://facebook.com/yourprofile" },
  { platform: "Facebook Page", label: "Facebook Page", src: "/socials/facebook.svg", placeholder: "https://facebook.com/yourpage" },
  { platform: "Instagram", label: "Instagram", src: "/socials/instagram.svg", placeholder: "https://instagram.com/yourhandle" },
  { platform: "TikTok", label: "TikTok", src: "/socials/tiktok.svg", placeholder: "https://tiktok.com/@yourhandle" },
];

// Match a saved social platform string to its official local icon.
export function getSocialBrand(platform: string): SocialPlatformOption | null {
  const key = platform.trim().toLowerCase();
  if (key.includes("facebook") && key.includes("page")) return SOCIAL_PLATFORMS[1];
  if (key.includes("facebook") || key === "fb") return SOCIAL_PLATFORMS[0];
  if (key.includes("instagram") || key === "ig") return SOCIAL_PLATFORMS[2];
  if (key.includes("tiktok")) return SOCIAL_PLATFORMS[3];
  return null;
}
