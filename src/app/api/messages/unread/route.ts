import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUnreadCounts } from "@/services/messaging-read.service";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json(
      { direct: 0, transaction: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const counts = await getUnreadCounts(user.id);
  return NextResponse.json(counts, { headers: { "Cache-Control": "no-store" } });
}
