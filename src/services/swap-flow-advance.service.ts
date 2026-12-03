import "server-only";
import { prisma } from "@/lib/prisma";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { serializeSwapFlowState } from "@/lib/utils/swap-flow";
import {
  buildAccountBindingGuideMessage,
  SYSTEM_MESSAGE_PREFIX,
} from "@/lib/utils/transaction-messages";
import type { SwapStep } from "@/types/transaction";
import { purgeListingMedia } from "./listing-media-cleanup.service";
import { loadSwapTransaction } from "./swap-flow.service";

export async function advanceSwapStep(transactionId: string, userId: string) {
  const { record, state, midmanName, nameOf } = await loadSwapTransaction(transactionId);
  const t1Name = nameOf(state.trader1Id);
  const t2Name = nameOf(state.trader2Id);
  const heldRole = record.transactionType === "SWAP_WITH_CASH" ? "Trader 2" : "Trader 1";
  const otherRole = record.transactionType === "SWAP_WITH_CASH" ? "Trader 1" : "Trader 2";
  const now = new Date();

  const transitions: Partial<
    Record<SwapStep, { actorId: string | null; next: SwapStep; event: string; summary: string; msg: string; sendGuide?: boolean }>
  > = {
    T1_REBIND: {
      actorId: state.trader1Id, next: "MIDMAN_HOLD", event: "SWAP_T1_REBIND_REQUESTED",
      summary: `${t1Name} (${heldRole}) requested rebind to midman email.`,
      msg: `${SYSTEM_MESSAGE_PREFIX}@${t1Name} (**${heldRole}**) confirmed that the rebind to the midman's email has been requested. @${midmanName}, please verify and click **Confirm Account On Hold** below once secured.`,
    },
    MIDMAN_HOLD: {
      actorId: record.midmanProfile.userId, next: "T2_SURRENDER", event: "SWAP_MIDMAN_HOLD_CONFIRMED",
      summary: `Midman confirmed ${t1Name}'s account is on hold.`,
      msg: `${SYSTEM_MESSAGE_PREFIX}@${midmanName} confirmed that @${t1Name}'s account is now **ON HOLD**. @${t2Name} (**${otherRole}**), you can now directly surrender and bind your account to @${t1Name}. Click **Confirm Account Bound** below once done.`,
      sendGuide: true,
    },
    T2_SURRENDER: {
      actorId: state.trader2Id, next: "T1_CONFIRM", event: "SWAP_T2_SURRENDERED",
      summary: `${t2Name} (${otherRole}) confirmed account bound to ${t1Name}.`,
      msg: `${SYSTEM_MESSAGE_PREFIX}@${t2Name} (**${otherRole}**) confirmed that the account has been bound to @${t1Name}. @${t1Name} (**${heldRole}**), please check and secure the account thoroughly, then click **Confirm Account Received** below.`,
    },
    T1_CONFIRM: {
      actorId: state.trader1Id, next: "T2_EMAIL", event: "SWAP_T1_CONFIRMED",
      summary: `${t1Name} (${heldRole}) confirmed receiving ${t2Name}'s account.`,
      msg: `${SYSTEM_MESSAGE_PREFIX}@${t1Name} (**${heldRole}**) confirmed the account is received and secured! @${t2Name} (**${otherRole}**), please send your email address below so @${midmanName} can release and rebind the held account to you.`,
    },
    MIDMAN_RELEASE: {
      actorId: record.midmanProfile.userId, next: "T2_CONFIRM", event: "SWAP_MIDMAN_RELEASED",
      summary: `Midman released held account to ${t2Name} (${state.trader2Email ?? ""}).`,
      msg: `${SYSTEM_MESSAGE_PREFIX}@${midmanName} confirmed that the held account has been released to @${t2Name}'s email (**${state.trader2Email ?? ""}**). @${t2Name} (**${otherRole}**), please check and secure the account thoroughly, then click **Confirm Transaction Done** below.`,
    },
  };

  const rule = transitions[state.step];
  if (rule) {
    if (userId !== rule.actorId) throw new Error("You are not authorized for this swap step.");
    const nextState = { ...state, step: rule.next };
    await prisma.$transaction([
      prisma.transaction.update({ where: { id: transactionId }, data: { fulfillmentNotes: serializeSwapFlowState(nextState), updatedAt: now } }),
      prisma.transactionEvent.create({ data: { transactionId, actorId: userId, eventType: rule.event, summary: rule.summary } }),
      ...(rule.sendGuide ? [prisma.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: buildAccountBindingGuideMessage(), createdAt: now } })] : []),
      prisma.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: rule.msg, createdAt: new Date(now.getTime() + 10) } }),
      prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date(now.getTime() + 10) } }),
    ]);
    return { step: rule.next, completed: false };
  }

  if (state.step !== "T2_CONFIRM") throw new Error("No confirmation button is active for this step.");
  if (userId !== state.trader2Id) throw new Error(`Only ${otherRole} can confirm final receipt.`);

  const payout = calculatePaymentBreakdown({
    itemPriceCentavos: record.agreedAmountCentavos ?? record.listing.priceCentavos,
    midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
    feePayer: record.feePayer,
    sellerFeeMode: record.sellerFeeMode,
  }).sellerPayoutCentavos;

  if (record.transactionType === "ACCOUNT_SWAP" || payout <= 0) {
    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: transactionId },
        data: { status: "COMPLETED", buyerConfirmedAt: now, completedAt: now },
      }),
      prisma.listing.update({ where: { id: record.listingId }, data: { status: "SOLD" } }),
      prisma.midmanProfile.update({ where: { id: record.midmanProfile.id }, data: { completedCount: { increment: 1 } } }),
      prisma.transactionQueue.updateMany({ where: { transactionId }, data: { status: "COMPLETED" } }),
      prisma.transactionEvent.create({
        data: { transactionId, actorId: userId, eventType: "TRANSACTION_COMPLETED", summary: `${t2Name} (Trader 2) confirmed receipt. Swap completed.` },
      }),
      prisma.message.create({
        data: {
          conversationId: record.conversationId,
          senderId: record.midmanProfile.userId,
          body: `${SYSTEM_MESSAGE_PREFIX}@${t2Name} (**Trader 2**) confirmed receiving the held account! Transaction completed. Both parties can now leave a review.`,
          createdAt: now,
        },
      }),
      prisma.message.create({
        data: {
          conversationId: record.conversationId,
          senderId: record.midmanProfile.userId,
          body: `Thank you for trusting ${midmanName} and egamesbnsph! Consider rating and leaving a comment here: /midmen/${record.midmanProfile.id}#vouches`,
          createdAt: new Date(now.getTime() + 10),
        },
      }),
      prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date(now.getTime() + 10) } }),
    ]);
    void purgeListingMedia(record.listingId);
    return { step: "COMPLETED", completed: true };
  }

  // Swap + Add Cash: accounts swapped, now collect Cash Receiver (Trader 1 / seller) payout details
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { status: "FULFILLMENT_PENDING", fulfillmentNotes: null, buyerConfirmedAt: now, updatedAt: now },
    }),
    prisma.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "SWAP_ACCOUNTS_DONE", summary: "Both accounts swapped. Waiting for Trader 1 payout details." },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Both accounts are swapped and confirmed!\n@${t2Name} (**Trader 1**), please fill out your payment details below so I can release your ${formatPhpFromCentavos(payout)}.`,
        createdAt: now,
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } }),
  ]);
  return { step: "FULFILLMENT_PENDING", completed: false };
}
