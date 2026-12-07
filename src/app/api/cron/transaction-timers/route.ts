import { NextResponse } from "next/server";
import { expireStaleTransactions } from "@/services/stale-transaction.service";
import { processPayoutAutoComplete } from "@/services/payout-auto-complete.service";

// Secured hourly cron endpoint for 3h pre-payment expiry and 24h payout auto-completion
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [prepay, payout] = await Promise.all([
    expireStaleTransactions(3),
    processPayoutAutoComplete(),
  ]);

  return NextResponse.json({ ok: true, prepay, payout });
}
