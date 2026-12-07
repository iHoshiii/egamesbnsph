"use server";

import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  getOrCreateDirectConversation,
  sendMessage,
} from "@/services/messaging.service";
import { getUnreadCounts, markConversationRead } from "@/services/messaging-read.service";
import { proposeMidman, respondToProposal } from "@/services/proposal.service";
import {
  proposeMidmanSchema,
  respondProposalSchema,
  sendMessageSchema,
} from "@/lib/validations/messaging";
import { pesosToCentavos } from "@/lib/utils/currency";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function startConversationAction(listingId: string) {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect(`/login?next=/listings/${listingId}`);
  }

  const rl = await checkPersistentRateLimit(`conv:start:${user.id}`, 15, 60_000);
  if (!rl.allowed) {
    redirect(`/listings/${listingId}?error=rate_limited`);
  }

  let conversationId: string;
  try {
    conversationId = await getOrCreateDirectConversation(user.id, listingId);
  } catch {
    redirect(`/listings/${listingId}?error=unavailable`);
  }
  redirect(`/messages/${conversationId}`);
}

export async function sendMessageAction(conversationId: string, body: string) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return { error: "You must be signed in to send messages." };
  }

  const rl = await checkPersistentRateLimit(`msg:send:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return { error: "You are sending messages too fast. Wait a moment." };
  }

  const parsed = sendMessageSchema.safeParse({ conversationId, body });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid message." };
  }

  try {
    const message = await sendMessage(
      parsed.data.conversationId,
      user.id,
      parsed.data.body,
    );
    return {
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
    };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not send your message. Please try again.") };
  }
}

export async function markConversationReadAction(conversationId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { ok: false, direct: 0, transaction: 0 };
  await markConversationRead(conversationId, user.id);
  const counts = await getUnreadCounts(user.id);
  return { ok: true, ...counts };
}

export async function proposeMidmanAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return { error: "You must be signed in." };
  }

  const parsed = proposeMidmanSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid proposal." };
  }

  try {
    const proposal = await proposeMidman({
      conversationId: parsed.data.conversationId,
      proposedById: user.id,
      midmanProfileId: parsed.data.midmanProfileId,
      transactionType: parsed.data.transactionType,
      agreedPriceCentavos:
        parsed.data.transactionType === "ACCOUNT_SWAP" ? 0 : pesosToCentavos(parsed.data.agreedPricePesos),
      proposerRole: parsed.data.proposerRole,
    });
    return { proposal };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not send midman proposal. Please try again.") };
  }
}

export async function respondProposalAction(
  proposalId: string,
  decision: "ACCEPT" | "REJECT",
) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return { error: "You must be signed in." };
  }

  const parsed = respondProposalSchema.safeParse({ proposalId, decision });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid response." };
  }

  try {
    const proposal = await respondToProposal(
      parsed.data.proposalId,
      user.id,
      parsed.data.decision,
    );
    return { proposal };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not respond to the proposal. Please try again.") };
  }
}
