"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  deleteConversationForUser,
  removeMessageForUser,
} from "@/services/messaging-delete.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const uuidSchema = z.string().uuid();
const removeMessageSchema = z.object({
  messageId: z.string().uuid(),
  mode: z.enum(["FOR_ME", "FOR_EVERYONE"]),
});

export async function deleteConversationAction(conversationId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!uuidSchema.safeParse(conversationId).success) {
    return { error: "Invalid conversation ID." };
  }
  try {
    await deleteConversationForUser(conversationId, user.id);
    revalidatePath("/messages");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not delete this conversation. Please try again.") };
  }
}

export async function removeMessageAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = removeMessageSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid message removal request." };
  try {
    return await removeMessageForUser(parsed.data.messageId, user.id, parsed.data.mode);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not remove this message. Please try again.") };
  }
}
