import { NextResponse } from "next/server";
import { z } from "zod";
import { getMidmanById } from "@/services/midman.service";

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid midman ID" }, { status: 400 });
  }

  const mm = await getMidmanById(id);
  if (!mm) {
    return NextResponse.json({ error: "Midman not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      id: mm.id,
      userId: mm.userId,
      displayName: mm.displayName,
      username: mm.user.profile?.username ?? "midman",
      avatarUrl: mm.user.profile?.avatarUrl ?? null,
      bio: mm.bio,
      ratingAverage: Number(mm.ratingAverage).toFixed(2),
      completedCount: mm.completedCount,
      feeDescription: mm.feeDescription,
      swapFeeCentavos: mm.swapFeeCentavos,
      swapWithCashFeeCentavos: mm.swapWithCashFeeCentavos,
      supportedGames: mm.supportedGames ?? [],
      feeTiers: mm.feeTiers.map((t) => ({
        id: t.id,
        minAmountCentavos: t.minAmountCentavos,
        maxAmountCentavos: t.maxAmountCentavos,
        flatFeeCentavos: t.flatFeeCentavos,
        percentBps: t.percentBps,
      })),
      paymentMethods: mm.paymentMethods.map((pm) => ({
        id: pm.id,
        methodName: pm.methodName,
        accountNumberMasked: pm.accountNumberMasked,
      })),
      socials: mm.socials.map((s) => ({
        id: s.id,
        platform: s.platform,
        handle: s.handle,
        url: s.url,
      })),
      reviews: mm.reviews.slice(0, 5).map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        reviewerName: r.reviewer.profile?.displayName ?? r.reviewer.profile?.username ?? "Buyer",
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
