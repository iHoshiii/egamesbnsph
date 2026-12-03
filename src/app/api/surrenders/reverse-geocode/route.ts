import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { reverseGeocodeLocation } from "@/lib/utils/reverse-geocode";

export async function GET(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rl = await checkPersistentRateLimit(`surrender:geo:${user.id}`, 20, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many location lookups." }, { status: 429 });

  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
  }

  const label = await reverseGeocodeLocation(lat, lng);
  return NextResponse.json({ label });
}
