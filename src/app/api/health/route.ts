import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

let lastDbPingAt = 0;
const DB_PING_COOLDOWN_MS = 60_000;

// Runs a throttled SELECT 1 so UptimeRobot keeps Supabase Free awake without hammering Postgres
export async function GET() {
  const now = Date.now();
  if (now - lastDbPingAt >= DB_PING_COOLDOWN_MS) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      lastDbPingAt = now;
    } catch {
      return NextResponse.json(
        { status: "degraded", service: "egamesbnsph", db: "unreachable" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  return NextResponse.json(
    { status: "ok", service: "egamesbnsph", db: "ok" },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
