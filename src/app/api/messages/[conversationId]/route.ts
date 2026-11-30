import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { prisma } from "@/lib/prisma";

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

  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    select: { id: true },
  });
  if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [messages, members] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: {
            id: true,
            profile: { select: { username: true, displayName: true } },
          },
        },
      },
    }),
    prisma.conversationMember.findMany({
      where: { conversationId },
      select: { userId: true, lastReadAt: true },
    }),
  ]);

  const readByUser: Record<string, string> = {};
  for (const m of members) {
    if (m.lastReadAt) readByUser[m.userId] = m.lastReadAt.toISOString();
  }

  return NextResponse.json(
    {
      messages: messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender.profile?.displayName ?? m.sender.profile?.username ?? "User",
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      })),
      readByUser,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
