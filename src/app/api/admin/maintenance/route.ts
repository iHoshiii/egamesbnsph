import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isAdminUser } from "@/services/admin.service";
import { expireStaleTransactions } from "@/services/stale-transaction.service";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const isCronAuthorized = Boolean(secret && authHeader === `Bearer ${secret}`);

  if (!isCronAuthorized) {
    const user = await getCurrentSessionUser();
    if (!user || !(await isAdminUser(user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const staleRes = await expireStaleTransactions(24);

  return NextResponse.json({
    ok: true,
    expiredDeals: staleRes.expiredCount,
  });
}
