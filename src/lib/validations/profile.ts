import { z } from "zod";
import { socialLinkItemSchema } from "./midman";

export const PROFILE_COOLDOWN_DAYS = 90;
export const PROFILE_COOLDOWN_MS = PROFILE_COOLDOWN_DAYS * 86_400_000;

export const updateUserProfileSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters.").max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters.")
    .max(30)
    .regex(/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers, and underscores."),
});

export const updateUserSocialsSchema = z.object({
  socials: z.array(socialLinkItemSchema).max(8),
});

import type { UserSocialLink } from "@/types/profile";
export type { UserSocialLink };

export function parseUserSocialLinks(raw: unknown): UserSocialLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      platform: typeof item.platform === "string" ? item.platform : "",
      handle: typeof item.handle === "string" ? item.handle : null,
      url: typeof item.url === "string" ? item.url : "",
    }))
    .filter((s) => s.platform && s.url);
}
