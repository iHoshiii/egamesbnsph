import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUnreadCounts, markConversationRead } from "@/services/messaging-read.service";

const markReadSchema = z.object({
  conversationId: z.string().uuid(),
});

export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, direct: 0, transaction: 0 }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const parsed = markReadSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid conversation ID." }, { status: 400 });
  }

  const lastReadAt = await markConversationRead(parsed.data.conversationId, user.id);
  const counts = await getUnreadCounts(user.id);
  return NextResponse.json(
    { ok: true, lastReadAt, ...counts },
    { headers: { "Cache-Control": "no-store" } },
  );
}
