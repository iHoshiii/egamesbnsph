import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./admin.service";

export type BlacklistValueType = "GAME_ID" | "GCASH_NUMBER" | "FACEBOOK_URL" | "USERNAME";

export function normalizeBlacklistValue(valueType: BlacklistValueType, raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (valueType === "GCASH_NUMBER") {
    return trimmed.replace(/[^0-9]/g, "");
  }
  if (valueType === "FACEBOOK_URL") {
    return trimmed.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/+$/, "");
  }
  if (valueType === "USERNAME") {
    return trimmed.replace(/^@/, "");
  }
  return trimmed.replace(/\s+/g, "");
}

export async function searchScamBlacklist(rawQuery: string) {
  const q = rawQuery.trim();
  if (q.length < 3) return { blacklistMatches: [], bannedUsers: [] };

  const digits = q.replace(/[^0-9]/g, "");
  const cleanUrl = q.toLowerCase().replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/+$/, "");
  const cleanUser = q.toLowerCase().replace(/^@/, "");

  const [blacklistMatches, bannedUsers] = await Promise.all([
    prisma.scamBlacklistEntry.findMany({
      where: {
        OR: [
          { valueNormalized: { contains: cleanUrl, mode: "insensitive" } },
          { valueNormalized: { contains: cleanUser, mode: "insensitive" } },
          ...(digits.length >= 6 ? [{ valueNormalized: { contains: digits } }] : []),
          { displayValue: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.userProfile.findMany({
      where: {
        status: "BANNED",
        OR: [
          { username: { contains: cleanUser, mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { username: true, displayName: true, status: true, updatedAt: true },
      take: 10,
    }),
  ]);

  return {
    blacklistMatches: blacklistMatches.map((m) => ({
      id: m.id,
      valueType: m.valueType,
      displayValue: m.displayValue,
      reason: m.reason,
      createdAt: m.createdAt.toISOString(),
    })),
    bannedUsers: bannedUsers.map((u) => ({
      username: u.username,
      displayName: u.displayName,
      status: u.status,
      updatedAt: u.updatedAt.toISOString(),
    })),
  };
}

export async function listScamBlacklist() {
  const rows = await prisma.scamBlacklistEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((r) => ({
    id: r.id,
    valueType: r.valueType,
    displayValue: r.displayValue,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function addScamBlacklistEntry(
  adminUserId: string,
  valueType: BlacklistValueType,
  displayValue: string,
  reason: string,
) {
  await requireAdmin(adminUserId);
  const valueNormalized = normalizeBlacklistValue(valueType, displayValue);
  if (valueNormalized.length < 3) throw new Error("Identifier is too short.");

  const entry = await prisma.scamBlacklistEntry.upsert({
    where: { valueType_valueNormalized: { valueType, valueNormalized } },
    create: { valueType, valueNormalized, displayValue: displayValue.trim(), reason: reason.trim(), addedById: adminUserId },
    update: { displayValue: displayValue.trim(), reason: reason.trim(), addedById: adminUserId },
  });
  await prisma.auditLog.create({
    data: { actorId: adminUserId, action: "BLACKLIST_ADDED", targetType: "BLACKLIST", targetId: entry.id, metadata: `${valueType}: ${displayValue.trim()}` },
  });
  return entry;
}

export async function removeScamBlacklistEntry(adminUserId: string, id: string) {
  await requireAdmin(adminUserId);
  await prisma.scamBlacklistEntry.delete({ where: { id } });
  await prisma.auditLog.create({
    data: { actorId: adminUserId, action: "BLACKLIST_REMOVED", targetType: "BLACKLIST", targetId: id },
  });
}
