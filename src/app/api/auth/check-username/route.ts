import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { getRequestIp } from "@/lib/utils/request-ip";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("username")?.trim() ?? "";

  if (!USERNAME_PATTERN.test(raw)) {
    return NextResponse.json({ available: false, reason: "invalid" });
  }

  const ip = await getRequestIp();
  const rl = await checkPersistentRateLimit(`check-username:ip:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many checks. Please slow down." }, { status: 429 });
  }

  const existing = await prisma.userProfile.findFirst({
    where: { username: { equals: raw, mode: "insensitive" } },
    select: { id: true },
  });

  return NextResponse.json({ available: !existing });
}
