import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getTransactionListItems } from "@/services/transaction-list.service";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const items = await getTransactionListItems(user.id);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
