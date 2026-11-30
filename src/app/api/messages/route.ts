import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getDirectConversationListItems } from "@/services/messaging-list.service";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const items = await getDirectConversationListItems(user.id);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
