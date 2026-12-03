import { parseSwapFlowState } from "./swap-flow";
import type { TransactionTypeValue } from "@/types/payment";

export const PREPAY_EXPIRE_HOURS = 3;
export const PAYOUT_AUTO_COMPLETE_HOURS = 24;
export const GHOST_OVERRIDE_HOURS = 24;

export const HOUR_MS = 60 * 60 * 1000;

export interface RoomTimerInfo {
  kind: "PREPAY_EXPIRE" | "PAYOUT_AUTO_COMPLETE" | "GHOST_OVERRIDE";
  deadlineMs: number;
  remainingMs: number;
  expired: boolean;
  label: string;
}

export function extractPayoutMeta(raw: string | null): {
  hasReceipt: boolean;
  payoutSentAtMs: number | null;
} {
  if (!raw) return { hasReceipt: false, payoutSentAtMs: null };
  try {
    const parsed = JSON.parse(raw) as { payoutReceiptUrl?: string | null; payoutSentAt?: string | null };
    const sentMs = parsed.payoutSentAt ? Date.parse(parsed.payoutSentAt) : Number.NaN;
    return {
      hasReceipt: Boolean(parsed.payoutReceiptUrl),
      payoutSentAtMs: Number.isFinite(sentMs) ? sentMs : null,
    };
  } catch {
    return { hasReceipt: false, payoutSentAtMs: null };
  }
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return "now";
  const totalMins = Math.ceil(ms / 60_000);
  if (totalMins < 60) return `${totalMins}m`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function getRoomTimerInfo(
  room: {
    status: string;
    transactionType: TransactionTypeValue;
    buyerId: string;
    sellerId: string;
    buyerApproved: boolean;
    sellerApproved: boolean;
    fulfillmentNotes: string | null;
    surrenderBlocking: boolean;
    updatedAt: string;
  },
  nowMs = Date.now(),
): RoomTimerInfo | null {
  const updatedMs = Date.parse(room.updatedAt);
  if (!Number.isFinite(updatedMs)) return null;

  if (["MIDMAN_ASSIGNED", "QUEUED", "PAYMENT_PENDING"].includes(room.status)) {
    const deadlineMs = updatedMs + PREPAY_EXPIRE_HOURS * HOUR_MS;
    const remainingMs = Math.max(0, deadlineMs - nowMs);
    return {
      kind: "PREPAY_EXPIRE",
      deadlineMs,
      remainingMs,
      expired: remainingMs <= 0,
      label:
        remainingMs > 0
          ? `Auto-cancels in ${formatRemainingTime(remainingMs)} if inactive.`
          : "Pending auto-cancellation due to inactivity.",
    };
  }

  if (room.status === "FULFILLMENT_PENDING") {
    const meta = extractPayoutMeta(room.fulfillmentNotes);
    if (!meta.hasReceipt) return null;
    const startMs = meta.payoutSentAtMs ?? updatedMs;
    const deadlineMs = startMs + PAYOUT_AUTO_COMPLETE_HOURS * HOUR_MS;
    const remainingMs = Math.max(0, deadlineMs - nowMs);
    return {
      kind: "PAYOUT_AUTO_COMPLETE",
      deadlineMs,
      remainingMs,
      expired: remainingMs <= 0,
      label:
        remainingMs > 0
          ? `Auto-completes in ${formatRemainingTime(remainingMs)} unless confirmed or disputed.`
          : "Ready to auto-complete (24h elapsed).",
    };
  }

  if (room.status === "PAYMENT_VERIFIED" && !room.surrenderBlocking) {
    const directBuyWaitingBuyer =
      room.transactionType === "DIRECT_BUY" && room.sellerApproved && !room.buyerApproved;
    const swapStep =
      room.transactionType !== "DIRECT_BUY"
        ? parseSwapFlowState(room.fulfillmentNotes, room.transactionType, room.buyerId, room.sellerId).step
        : null;
    const swapWaitingConfirm = swapStep === "T1_CONFIRM" || swapStep === "T2_CONFIRM";
    if (!directBuyWaitingBuyer && !swapWaitingConfirm) return null;

    const deadlineMs = updatedMs + GHOST_OVERRIDE_HOURS * HOUR_MS;
    const remainingMs = Math.max(0, deadlineMs - nowMs);
    return {
      kind: "GHOST_OVERRIDE",
      deadlineMs,
      remainingMs,
      expired: remainingMs <= 0,
      label:
        remainingMs > 0
          ? `If the other party stays unresponsive, Midman override unlocks in ${formatRemainingTime(remainingMs)}.`
          : "24h passed with no response. Midman can now verify proof and force-release.",
    };
  }

  return null;
}
