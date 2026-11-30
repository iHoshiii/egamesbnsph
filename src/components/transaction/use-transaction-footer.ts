"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { respondAssignmentAction } from "@/app/actions/transaction";
import {
  acknowledgeFlowAction,
  deleteCancelledTransactionAction,
} from "@/app/actions/transaction-setup";
import type { ChatFooterAction } from "@/components/messaging/chat-room";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

export function useTransactionFooter(
  room: TransactionRoomState | null,
  currentUserId: string,
  refreshRoom: () => void,
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const ackCount = (room?.buyerApproved ? 1 : 0) + (room?.sellerApproved ? 1 : 0);
  const needsAcknowledge = Boolean(
    room &&
      room.setupStage === "ACKNOWLEDGE_FLOW" &&
      !room.isMidman &&
      ((room.isBuyer && !room.buyerApproved) || (room.isSeller && !room.sellerApproved)),
  );

  async function handleAcknowledge() {
    if (!room || busy) return;
    setBusy(true);
    const res = await acknowledgeFlowAction(room.id);
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    // Unlock chatbox immediately in cache without waiting for a second round-trip
    const advanced = "advanced" in res && Boolean(res.advanced);
    queryClient.setQueryData<TransactionRoomState>(queryKeys.transaction(room.id), (old) =>
      old
        ? {
            ...old,
            buyerApproved: old.isBuyer ? true : old.buyerApproved,
            sellerApproved: old.isSeller ? true : old.sellerApproved,
            setupStage: advanced ? "FEE_PAYER_VOTE" : old.setupStage,
          }
        : old,
    );
    toast.success("Confirmed! You can chat normally now.");
    refreshRoom();
  }

  async function handleAssignment(accept: boolean) {
    if (!room || busy) return;
    setBusy(true);
    const res = await respondAssignmentAction(room.id, accept);
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    queryClient.setQueryData<TransactionRoomState>(queryKeys.transaction(room.id), (old) =>
      old
        ? {
            ...old,
            status: accept ? "QUEUED" : "CANCELLED",
            setupStage: accept ? "ACKNOWLEDGE_FLOW" : old.setupStage,
          }
        : old,
    );
    toast.success(accept ? "Assignment accepted." : "Assignment declined.");
    refreshRoom();
  }

  async function handleDeleteAndGoHome() {
    if (!room || busy) return;
    setBusy(true);
    const res = await deleteCancelledTransactionAction(room.id);
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(currentUserId) });
    toast.success("Declined transaction deleted.");
    router.push("/");
  }

  const directHref = room?.directConversationId ? `/messages/${room.directConversationId}` : "/messages";
  const lockedRedirect =
    room?.status === "CANCELLED" && !room.isMidman
      ? {
          href: directHref,
          label: "Go Back to Chat",
          note: "The midman declined this transaction. Return to your conversation to choose another midman.",
        }
      : room?.status === "COMPLETED" && room.isSeller
        ? {
            href: directHref,
            label: "Mark the account as Sold and Go Back to Messages",
            note: "Transaction completed. Your listing is marked as sold and direct chat is open again.",
          }
        : room?.status === "COMPLETED" && room.isBuyer
          ? {
              href: directHref,
              label: "Go back to Chat",
              note: "Transaction completed. Your direct chat with the seller is open again.",
            }
          : room?.status === "COMPLETED" && room.isMidman
            ? {
                href: "/transactions",
                label: "Back to Transactions",
                note: "Transaction completed. This room is now closed.",
              }
            : null;

  const footerAction: ChatFooterAction | null =
    room?.isMidman && room.status === "MIDMAN_ASSIGNED"
      ? {
          label: busy ? "Updating..." : "Accept",
          note: "Accept this midman assignment to start the transaction and unlock chat, or decline it.",
          busy,
          onClick: () => handleAssignment(true),
          secondaryLabel: "Decline",
          onSecondaryClick: () => handleAssignment(false),
        }
      : room?.status === "CANCELLED" && room.isMidman
        ? {
            label: busy ? "Deleting..." : "Delete and Go Back Home",
            note: "You declined this transaction. Delete this room so it no longer stays in your list.",
            busy,
            onClick: handleDeleteAndGoHome,
          }
        : needsAcknowledge
          ? {
              label: busy ? "Confirming..." : "Understand and Continue",
              note: `Read the midman's transaction process above and click below to unlock chat (${ackCount}/2 confirmed).`,
              busy,
              onClick: handleAcknowledge,
            }
          : null;

  return { lockedRedirect, footerAction };
}
