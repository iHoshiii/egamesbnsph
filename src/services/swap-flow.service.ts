import "server-only";
import { prisma } from "@/lib/prisma";
import {
  evaluateHoldVotes,
  parseSwapFlowState,
  serializeSwapFlowState,
} from "@/lib/utils/swap-flow";
import { isSurrenderBlockingProgress } from "@/lib/utils/surrender-flow";
import { buildAccountBindingGuideMessage, SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { lockTransactionRow } from "./transaction-lock";

export async function loadSwapTransaction(transactionId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
    },
  });
  if (!record || record.status !== "PAYMENT_VERIFIED") {
    throw new Error("Swap flow is only active after payment verification.");
  }
  if (isSurrenderBlockingProgress(record.surrenderStage)) {
    throw new Error("Complete the info surrender step before continuing the swap.");
  }
  if (record.transactionType !== "ACCOUNT_SWAP" && record.transactionType !== "SWAP_WITH_CASH") {
    throw new Error("Swap flow only applies to swap transactions.");
  }
  const state = parseSwapFlowState(
    record.fulfillmentNotes,
    record.transactionType,
    record.buyerId,
    record.sellerId,
  );
  const buyerName = record.buyer.profile?.displayName ?? record.buyer.profile?.username ?? "Party A";
  const sellerName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Party B";
  const nameOf = (uid: string | null) =>
    uid === record.buyerId ? buyerName : uid === record.sellerId ? sellerName : "Trader";
  return { record, state, buyerName, sellerName, midmanName: record.midmanProfile.displayName, nameOf };
}

export async function voteSwapHoldAccount(
  transactionId: string,
  userId: string,
  targetUserId: string,
) {
  const { record, state, midmanName, nameOf } = await loadSwapTransaction(transactionId);
  if (state.step !== "HOLD_VOTE") throw new Error("Hold account vote is not active.");
  if (userId !== record.buyerId && userId !== record.sellerId) {
    throw new Error("Only the two trading parties can vote.");
  }
  if (targetUserId !== record.buyerId && targetUserId !== record.sellerId) {
    throw new Error("Invalid party selected.");
  }

  return prisma.$transaction(async (tx) => {
    await lockTransactionRow(tx, transactionId);
    const fresh = await tx.transaction.findUnique({ where: { id: transactionId }, select: { fulfillmentNotes: true } });
    const freshState = parseSwapFlowState(fresh?.fulfillmentNotes ?? null, record.transactionType, record.buyerId, record.sellerId);
    if (freshState.step !== "HOLD_VOTE") return { advanced: true, votedCount: 2, conflict: false };

    const nextVotes = { ...freshState.holdVotes, [userId]: targetUserId };
    const ev = evaluateHoldVotes(nextVotes, [record.buyerId, record.sellerId]);

    if (!ev.agreed || !ev.trader1Id || !ev.trader2Id) {
      await tx.transaction.update({
        where: { id: transactionId },
        data: { fulfillmentNotes: serializeSwapFlowState({ ...freshState, holdVotes: nextVotes }) },
      });
      return { advanced: false, votedCount: ev.votedCount, conflict: ev.conflict };
    }

    const nextState = { ...freshState, step: "MIDMAN_EMAIL" as const, holdVotes: nextVotes, trader1Id: ev.trader1Id, trader2Id: ev.trader2Id };
    const t1Name = nameOf(ev.trader1Id);
    const t2Name = nameOf(ev.trader2Id);
    const now = new Date();

    await tx.transaction.update({ where: { id: transactionId }, data: { fulfillmentNotes: serializeSwapFlowState(nextState), updatedAt: now } });
    await tx.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "SWAP_HOLD_AGREED", summary: `Both parties agreed to hold ${t1Name}'s account (Trader 1).` },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `${SYSTEM_MESSAGE_PREFIX}Both parties agreed to hold @${t1Name}'s account! @${t1Name} is **Trader 1** and @${t2Name} is **Trader 2**. @${midmanName}, please send the email address below where @${t1Name} can rebind the account.`,
        createdAt: now,
      },
    });
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } });
    return { advanced: true, votedCount: 2, conflict: false };
  });
}

export async function submitSwapEmail(transactionId: string, userId: string, rawEmail: string) {
  const email = rawEmail.trim();
  const { record, state, midmanName, nameOf } = await loadSwapTransaction(transactionId);
  const now = new Date();
  const isMidmanStep = state.step === "MIDMAN_EMAIL";
  if (!isMidmanStep && state.step !== "T2_EMAIL") {
    throw new Error("Email submission is not active at this step.");
  }
  if (isMidmanStep && userId !== record.midmanProfile.userId) {
    throw new Error("Only the assigned midman can send the hold email.");
  }
  if (!isMidmanStep && userId !== state.trader2Id) {
    throw new Error("Only Trader 2 can submit the release email.");
  }

  const nextState = isMidmanStep
    ? { ...state, step: "T1_REBIND" as const, midmanEmail: email }
    : { ...state, step: "MIDMAN_RELEASE" as const, trader2Email: email };
  const t1Name = nameOf(state.trader1Id);
  const heldRole = record.transactionType === "SWAP_WITH_CASH" ? "Trader 2" : "Trader 1";
  const body = isMidmanStep
    ? `@${t1Name} (${heldRole}), please rebind your account to this email address: **${email}**\nClick **Confirm Rebind Requested** below once you have requested the rebind.`
    : `@${midmanName}, please rebind the held account to my email address: **${email}**\nClick **Confirm Account Released** below once done.`;

  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { fulfillmentNotes: serializeSwapFlowState(nextState), updatedAt: now },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId,
        actorId: userId,
        eventType: isMidmanStep ? "SWAP_MIDMAN_EMAIL" : "SWAP_T2_EMAIL",
        summary: isMidmanStep ? "Midman sent hold email address." : "Trader 2 sent target rebind email.",
      },
    }),
    prisma.message.create({ data: { conversationId: record.conversationId, senderId: userId, body, createdAt: now } }),
    ...(isMidmanStep
      ? [prisma.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: buildAccountBindingGuideMessage(), createdAt: new Date(now.getTime() + 10) } })]
      : []),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date(now.getTime() + 10) } }),
  ]);
  return { step: nextState.step };
}
