import "server-only";
import { prisma } from "@/lib/prisma";
import { canUnsendMessage, isAutomatedMessage } from "@/lib/utils/automated-message";

export async function deleteConversationForUser(conversationId: string, userId: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { id: true, type: true },
  });
  if (!conv) throw new Error("Conversation not found.");
  if (conv.type !== "DIRECT") {
    throw new Error("Transaction rooms cannot be deleted from here.");
  }

  const now = new Date();
  const updated = await prisma.conversationMember.updateMany({
    where: { conversationId, userId },
    data: { hiddenAt: now, lastReadAt: now },
  });
  if (updated.count === 0) {
    throw new Error("You are not a member of this conversation.");
  }
  return { ok: true };
}

export async function removeMessageForUser(
  messageId: string,
  userId: string,
  mode: "FOR_ME" | "FOR_EVERYONE",
) {
  const msg = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      conversationId: true,
      senderId: true,
      body: true,
      createdAt: true,
      unsentAt: true,
      deletedForUserIds: true,
    },
  });
  if (!msg) throw new Error("Message not found.");

  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId: msg.conversationId, userId } },
    select: { id: true },
  });
  if (!member) throw new Error("You are not a member of this conversation.");

  if (isAutomatedMessage(msg.body)) {
    throw new Error("Automated messages cannot be removed.");
  }

  if (mode === "FOR_EVERYONE") {
    if (msg.senderId !== userId) {
      throw new Error("Only the sender can unsend a message for everyone.");
    }
    if (!canUnsendMessage(msg.createdAt)) {
      throw new Error("Messages can only be unsent for everyone within 15 minutes.");
    }
    const now = new Date();
    await prisma.message.update({
      where: { id: messageId },
      data: { unsentAt: now, body: "Message unsent" },
    });
    return { ok: true, mode, messageId, conversationId: msg.conversationId };
  }

  if (!msg.deletedForUserIds.includes(userId)) {
    await prisma.message.update({
      where: { id: messageId },
      data: { deletedForUserIds: { push: userId } },
    });
  }
  return { ok: true, mode, messageId, conversationId: msg.conversationId };
}
