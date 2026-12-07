import "server-only";
import { prisma } from "@/lib/prisma";
import { PROFILE_COOLDOWN_MS } from "@/lib/validations/profile";
import type { SocialLinkFormItem } from "@/lib/validations/midman";

export async function updateUserProfile(
  userId: string,
  input: { displayName: string; username: string },
  options: { isAdmin?: boolean } = {},
) {
  const isAdmin = Boolean(options.isAdmin);
  const existing = await prisma.userProfile.findUnique({
    where: { userId },
    select: { displayName: true, username: true, profileUpdatedAt: true },
  });
  if (!existing) throw new Error("Profile not found.");

  const midman = await prisma.midmanProfile.findUnique({ where: { userId }, select: { id: true } });
  if (midman && !isAdmin) {
    throw new Error("Midman profiles must be updated by an admin.");
  }

  const unchanged =
    existing.displayName === input.displayName &&
    existing.username.toLowerCase() === input.username.toLowerCase();
  if (unchanged) return { ok: true, profileUpdatedAt: existing.profileUpdatedAt?.toISOString() ?? null };

  if (!isAdmin && existing.profileUpdatedAt) {
    const nextAllowedMs = existing.profileUpdatedAt.getTime() + PROFILE_COOLDOWN_MS;
    if (Date.now() < nextAllowedMs) {
      const nextDate = new Date(nextAllowedMs).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      throw new Error(`You can only change your name or username once every 90 days. Next change available on ${nextDate}.`);
    }
  }

  const taken = await prisma.userProfile.findFirst({
    where: { username: { equals: input.username.trim(), mode: "insensitive" }, userId: { not: userId } },
    select: { id: true },
  });
  if (taken) throw new Error("This username is already in use.");

  const now = new Date();
  await prisma.userProfile.update({
    where: { userId },
    data: {
      displayName: input.displayName,
      username: input.username,
      ...(isAdmin ? {} : { profileUpdatedAt: now }),
    },
  });

  if (midman) {
    await prisma.midmanProfile.update({
      where: { id: midman.id },
      data: { displayName: input.displayName },
    });
  }

  return { ok: true, profileUpdatedAt: isAdmin ? existing.profileUpdatedAt?.toISOString() ?? null : now.toISOString() };
}

export async function updateUserSocials(userId: string, socials: SocialLinkFormItem[]) {
  const clean = socials.map((s) => ({
    platform: s.platform,
    handle: s.handle || null,
    url: s.url,
  }));

  await prisma.userProfile.update({
    where: { userId },
    data: { socialLinks: clean },
  });

  return { ok: true };
}

export async function updateUserAvatar(
  userId: string,
  avatarUrl: string | null,
  options: { isAdmin?: boolean } = {},
) {
  const isAdmin = Boolean(options.isAdmin);
  const existing = await prisma.userProfile.findUnique({
    where: { userId },
    select: { avatarUrl: true, avatarUpdatedAt: true },
  });
  if (!existing) throw new Error("Profile not found.");

  if (existing.avatarUrl === avatarUrl) {
    return { ok: true, avatarUrl, avatarUpdatedAt: existing.avatarUpdatedAt?.toISOString() ?? null };
  }

  const isRemoving = avatarUrl === null;
  if (!isAdmin && !isRemoving && existing.avatarUpdatedAt) {
    const nextAllowedMs = existing.avatarUpdatedAt.getTime() + PROFILE_COOLDOWN_MS;
    if (Date.now() < nextAllowedMs) {
      const nextDate = new Date(nextAllowedMs).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      throw new Error(`You can only change your profile picture once every 90 days. Next change available on ${nextDate}.`);
    }
  }

  const now = new Date();
  const shouldStamp = !isAdmin && !isRemoving;
  await prisma.userProfile.update({
    where: { userId },
    data: {
      avatarUrl,
      ...(shouldStamp ? { avatarUpdatedAt: now } : {}),
    },
  });

  return {
    ok: true,
    avatarUrl,
    avatarUpdatedAt: shouldStamp ? now.toISOString() : existing.avatarUpdatedAt?.toISOString() ?? null,
  };
}
