import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { sendMessage } from "@/services/messaging-read.service";
import { sendMessageSchema } from "@/lib/validations/messaging";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to send messages." }, { status: 401 });
  }

  const rl = await checkPersistentRateLimit(`msg:send:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "You are sending messages too fast. Wait a moment." },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = sendMessageSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message." },
      { status: 400 },
    );
  }

  try {
    const message = await sendMessage(
      parsed.data.conversationId,
      user.id,
      parsed.data.body,
    );
    return NextResponse.json(
      {
        message: {
          id: message.id,
          senderId: message.senderId,
          senderName:
            message.sender.profile?.displayName ??
            message.sender.profile?.username ??
            "User",
          body: message.body,
          createdAt: message.createdAt.toISOString(),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: toUserErrorMessage(err, "Could not send your message. Please try again.") },
      { status: 400 },
    );
  }
}
