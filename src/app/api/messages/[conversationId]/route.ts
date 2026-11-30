import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getInitialChatCache } from "@/services/messaging-detail.service";

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { conversationId } = await context.params;
  if (!idSchema.safeParse(conversationId).success) {
    return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  const payload = await getInitialChatCache(conversationId, user.id);
  if (!payload) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}
