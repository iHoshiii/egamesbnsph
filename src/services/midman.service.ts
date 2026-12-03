import "server-only";
import { prisma } from "@/lib/prisma";
import { CACHE_KEYS, cachedJson, invalidateCache } from "@/lib/redis";
import type { GameValue } from "@/lib/constants/games";
import { pesosToCentavos } from "@/lib/utils/currency";
import { formatFeeTierSummary, type FeeTierInput } from "@/lib/utils/midman-fee";
import type {
  FeeTierFormItem,
  PaymentMethodFormItem,
  SocialLinkFormItem,
} from "@/lib/validations/midman";

export async function getVerifiedMidmen() {
  return cachedJson(CACHE_KEYS.VERIFIED_MIDMEN, 60, () =>
    prisma.midmanProfile.findMany({
      where: { verificationStatus: "VERIFIED" },
      include: {
        user: { select: { profile: { select: { username: true, avatarUrl: true } } } },
        socials: true,
        paymentMethods: { where: { isActive: true } },
        feeTiers: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ completedCount: "desc" }, { createdAt: "asc" }],
    }),
  );
}

export async function getMidmanById(id: string) {
  return prisma.midmanProfile.findFirst({
    where: { id, verificationStatus: "VERIFIED" },
    include: {
      user: { select: { profile: { select: { username: true, avatarUrl: true } } } },
      socials: true,
      paymentMethods: { where: { isActive: true } },
      feeTiers: { orderBy: { sortOrder: "asc" } },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          reviewer: { select: { profile: { select: { displayName: true, username: true } } } },
        },
      },
    },
  });
}

export async function getMidmanProfileByUserId(userId: string) {
  return prisma.midmanProfile.findUnique({
    where: { userId },
    include: {
      feeTiers: { orderBy: { sortOrder: "asc" } },
      paymentMethods: true,
      socials: true,
    },
  });
}

export async function updateMidmanFeeTiers(
  userId: string,
  tiers: FeeTierFormItem[],
  swapFees?: { swapFeePesos?: number; swapWithCashFeePesos?: number },
) {
  const profile = await prisma.midmanProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new Error("Midman profile not found.");

  const sorted = [...tiers].sort((a, b) => a.minPesos - b.minPesos);
  const rows: FeeTierInput[] = sorted.map((t) => ({
    minAmountCentavos: pesosToCentavos(t.minPesos),
    maxAmountCentavos: t.maxPesos === null ? null : pesosToCentavos(t.maxPesos),
    flatFeeCentavos: t.feeType === "FLAT" ? pesosToCentavos(t.value) : null,
    percentBps: t.feeType === "PERCENT" ? Math.round(t.value * 100) : null,
  }));
  const feeDescription = formatFeeTierSummary(rows);
  const swapPatch = {
    ...(swapFees?.swapFeePesos !== undefined ? { swapFeeCentavos: pesosToCentavos(swapFees.swapFeePesos) } : {}),
    ...(swapFees?.swapWithCashFeePesos !== undefined ? { swapWithCashFeeCentavos: pesosToCentavos(swapFees.swapWithCashFeePesos) } : {}),
  };

  await prisma.$transaction([
    prisma.midmanFeeTier.deleteMany({ where: { midmanProfileId: profile.id } }),
    prisma.midmanFeeTier.createMany({
      data: rows.map((r, idx) => ({
        midmanProfileId: profile.id,
        minAmountCentavos: r.minAmountCentavos,
        maxAmountCentavos: r.maxAmountCentavos,
        flatFeeCentavos: r.flatFeeCentavos,
        percentBps: r.percentBps,
        sortOrder: idx,
      })),
    }),
    prisma.midmanProfile.update({ where: { id: profile.id }, data: { feeDescription, ...swapPatch } }),
  ]);

  await invalidateCache(CACHE_KEYS.VERIFIED_MIDMEN);
  return { feeDescription };
}

export async function updateMidmanPaymentMethods(userId: string, methods: PaymentMethodFormItem[]) {
  const profile = await prisma.midmanProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new Error("Midman profile not found.");
  await prisma.$transaction([
    prisma.midmanPaymentMethod.deleteMany({ where: { midmanProfileId: profile.id } }),
    prisma.midmanPaymentMethod.createMany({
      data: methods.map((m) => ({
        midmanProfileId: profile.id,
        methodName: m.methodName,
        accountName: m.accountName,
        accountNumberMasked: m.accountNumberMasked,
        qrCodeUrl: m.qrCodeUrl ?? null,
        isActive: m.isActive ?? true,
      })),
    }),
  ]);
  await invalidateCache(CACHE_KEYS.VERIFIED_MIDMEN);
  return { ok: true };
}

export async function updateMidmanSupportedGames(userId: string, games: GameValue[]) {
  const profile = await prisma.midmanProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new Error("Midman profile not found.");
  await prisma.midmanProfile.update({ where: { id: profile.id }, data: { supportedGames: Array.from(new Set(games)) } });
  await invalidateCache(CACHE_KEYS.VERIFIED_MIDMEN);
  return { ok: true };
}

export async function updateMidmanSocials(userId: string, socials: SocialLinkFormItem[]) {
  const profile = await prisma.midmanProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new Error("Midman profile not found.");
  await prisma.$transaction([
    prisma.midmanSocial.deleteMany({ where: { midmanProfileId: profile.id } }),
    ...(socials.length > 0
      ? [
          prisma.midmanSocial.createMany({
            data: socials.map((s) => ({
              midmanProfileId: profile.id,
              platform: s.platform,
              url: s.url,
              handle: s.handle || null,
            })),
          }),
        ]
      : []),
  ]);
  await invalidateCache(CACHE_KEYS.VERIFIED_MIDMEN);
  return { ok: true };
}
