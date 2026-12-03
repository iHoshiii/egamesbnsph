"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { respondAssignmentAction } from "@/app/actions/transaction";
import {
  acknowledgeFlowAction,
  deleteCancelledTransactionAction,
} from "@/app/actions/transaction-setup";
import {
  buildFooterAction,
  buildLockedRedirect,
  isRoomMarkedScam,
} from "./transaction-footer-state";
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
  const directHref = room?.directConversationId ? `/messages/${room.directConversationId}` : "/messages";

  // Auto-return buyer and seller to direct chat when an active room stops in realtime
  const prevStateRef = useRef<{ id: string; status: string } | null>(null);
  useEffect(() => {
    if (!room) return;
    const prev = prevStateRef.current;
    prevStateRef.current = { id: room.id, status: room.status };
    if (!prev || prev.id !== room.id) return;
    if (prev.status !== "CANCELLED" && room.status === "CANCELLED") {
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(currentUserId) });
      if (!room.isMidman) {
        toast.warning(
          isRoomMarkedScam(room)
            ? "The midman marked this transaction as Scam. Returning to your chat..."
            : "This transaction has ended. Returning to your chat...",
        );
        router.push(directHref);
      }
    }
  }, [room, currentUserId, directHref, queryClient, router]);

  async function handleAcknowledge() {
    if (!room || busy) return;
    setBusy(true);
    const res = await acknowledgeFlowAction(room.id);
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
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
    toast.success("Transaction removed.");
    router.push("/");
  }

  const lockedRedirect = buildLockedRedirect(room, directHref);
  const footerAction = buildFooterAction(room, busy, needsAcknowledge, ackCount, {
    onAccept: () => handleAssignment(true),
    onDecline: () => handleAssignment(false),
    onDelete: handleDeleteAndGoHome,
    onAcknowledge: handleAcknowledge,
  });

  return { lockedRedirect, footerAction };
}
