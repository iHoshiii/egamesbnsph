import type { ChatFooterAction } from "@/components/messaging/chat-room";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

export function isRoomMarkedScam(room: TransactionRoomState | null): boolean {
  const latest = room?.events[0]?.summary ?? "";
  return latest.includes("marked this transaction as Scam");
}

export function buildLockedRedirect(room: TransactionRoomState | null, directHref: string) {
  if (!room) return null;
  const latest = room.events[0]?.summary ?? "";
  const isScam = latest.includes("marked this transaction as Scam");
  const isCancelledByMidman = isScam || latest.includes("cancelled this transaction");

  if (room.status === "CANCELLED" && !room.isMidman) {
    const note = isScam
      ? "The midman marked this transaction as Scam and stopped the deal. Return to your chat."
      : isCancelledByMidman
        ? "The midman cancelled this transaction. Return to your conversation to continue chatting."
        : "The midman declined this transaction. Return to your conversation to choose another midman.";
    return { href: directHref, label: "Go Back to Chat", note };
  }
  if (room.status === "COMPLETED" && room.isSeller) {
    return {
      href: directHref,
      label: "Mark the account as Sold and Go Back to Messages",
      note: "Transaction completed. Your listing is marked as sold and direct chat is open again.",
    };
  }
  if (room.status === "COMPLETED" && room.isBuyer) {
    return {
      href: directHref,
      label: "Go back to Chat",
      note: "Transaction completed. Your direct chat with the seller is open again.",
    };
  }
  if (room.status === "COMPLETED" && room.isMidman) {
    return {
      href: "/",
      label: "Back to Home",
      note: "Transaction completed. This room is now closed.",
    };
  }
  return null;
}

export function buildFooterAction(
  room: TransactionRoomState | null,
  busy: boolean,
  needsAcknowledge: boolean,
  ackCount: number,
  handlers: {
    onAccept: () => void;
    onDecline: () => void;
    onDelete: () => void;
    onAcknowledge: () => void;
  },
): ChatFooterAction | null {
  if (!room) return null;
  const latest = room.events[0]?.summary ?? "";
  const isScam = latest.includes("marked this transaction as Scam");
  const isCancelledByMidman = isScam || latest.includes("cancelled this transaction");

  if (room.isMidman && room.status === "MIDMAN_ASSIGNED") {
    return {
      label: busy ? "Updating..." : "Accept",
      note: "Accept this midman assignment to start the transaction and unlock chat, or decline it.",
      busy,
      onClick: handlers.onAccept,
      secondaryLabel: "Decline",
      onSecondaryClick: handlers.onDecline,
    };
  }
  if (room.status === "CANCELLED" && room.isMidman) {
    const note = isScam
      ? "You marked this transaction as Scam. Delete this room so it no longer stays in your list."
      : isCancelledByMidman
        ? "You cancelled this transaction. Delete this room so it no longer stays in your list."
        : "You declined this transaction. Delete this room so it no longer stays in your list.";
    return {
      label: busy ? "Deleting..." : "Delete and Go Back Home",
      note,
      busy,
      onClick: handlers.onDelete,
    };
  }
  if (needsAcknowledge) {
    return {
      label: busy ? "Confirming..." : "Understand and Continue",
      note: `Read the midman's transaction process above and click below to unlock chat (${ackCount}/2 confirmed).`,
      busy,
      onClick: handlers.onAcknowledge,
    };
  }
  return null;
}
