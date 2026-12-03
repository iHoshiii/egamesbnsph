"use client";

import { useState } from "react";
import { toast } from "sonner";
import { postTransactionAction } from "@/lib/transaction-action-client";
import { parseSwapFlowState } from "@/lib/utils/swap-flow";
import { Button } from "@/components/ui/button";
import type { SwapStep, TransactionRoomState } from "@/types/transaction";
import { SwapCopyEmailChip, SwapEmailForm } from "./swap-email-form";
import { SwapHoldVoteBar } from "./swap-hold-vote-bar";

interface SwapFlowBarProps {
  room: TransactionRoomState;
  currentUserId: string;
  onMutated: () => void;
}

type ConfirmStep = Exclude<SwapStep, "HOLD_VOTE" | "MIDMAN_EMAIL" | "T2_EMAIL">;

export function SwapFlowBar({ room, currentUserId, onMutated }: SwapFlowBarProps) {
  const [busy, setBusy] = useState(false);
  const state = parseSwapFlowState(room.fulfillmentNotes, room.transactionType, room.buyerId, room.sellerId);
  const nameOf = (uid: string | null) =>
    uid === room.buyerId ? room.buyerName : uid === room.sellerId ? room.sellerName : "Trader";
  const t1Name = nameOf(state.trader1Id);
  const t2Name = nameOf(state.trader2Id);
  const isT1 = currentUserId === state.trader1Id;
  const isT2 = currentUserId === state.trader2Id;

  async function handleHoldVote(targetUserId: string) {
    setBusy(true);
    const res = await postTransactionAction({ action: "vote_swap_hold", transactionId: room.id, targetUserId });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    onMutated();
  }

  async function handleAdvance() {
    setBusy(true);
    const res = await postTransactionAction({ action: "advance_swap_step", transactionId: room.id });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Step confirmed.");
    onMutated();
  }

  if (state.step === "HOLD_VOTE") {
    return (
      <SwapHoldVoteBar
        room={room}
        currentUserId={currentUserId}
        holdVotes={state.holdVotes}
        busy={busy}
        onVote={handleHoldVote}
      />
    );
  }

  if (state.step === "MIDMAN_EMAIL" || state.step === "T2_EMAIL") {
    const isMmStep = state.step === "MIDMAN_EMAIL";
    if (isMmStep ? !room.isMidman : !isT2) return null;
    return (
      <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3 text-xs">
        <p className="font-semibold text-foreground">
          {isMmStep ? `Send hold email for ${t1Name}` : "Send your email to receive the held account"}
        </p>
        <SwapEmailForm
          transactionId={room.id}
          placeholder={isMmStep ? "Enter hold email for rebinding" : "Enter your email address"}
          buttonLabel={isMmStep ? "Send Hold Email" : "Send My Email"}
          onSubmitted={onMutated}
        />
      </div>
    );
  }

  const stepMeta: Record<ConfirmStep, {
    canAct: boolean; title: string; button: string; emailChip?: { label: string; email: string } | null;
  }> = {
    T1_REBIND: {
      canAct: isT1,
      title: "Rebind your account to the midman's email",
      button: "Confirm Rebind Requested",
      emailChip: state.midmanEmail ? { label: "Hold email", email: state.midmanEmail } : null,
    },
    MIDMAN_HOLD: {
      canAct: room.isMidman,
      title: `Confirm ${t1Name}'s account is on hold`,
      button: "Confirm Account On Hold",
    },
    T2_SURRENDER: {
      canAct: isT2,
      title: `Surrender and bind your account to ${t1Name}`,
      button: "Confirm Account Bound",
    },
    T1_CONFIRM: {
      canAct: isT1,
      title: `Check and secure ${t2Name}'s account`,
      button: "Confirm Account Received",
    },
    MIDMAN_RELEASE: {
      canAct: room.isMidman,
      title: `Release held account to ${t2Name}`,
      button: "Confirm Account Released",
      emailChip: state.trader2Email ? { label: "Release email", email: state.trader2Email } : null,
    },
    T2_CONFIRM: {
      canAct: isT2,
      title: "Check and secure the released account",
      button: "Confirm Transaction Done",
    },
  };

  const meta = stepMeta[state.step];
  if (!meta.canAct) return null;

  return (
    <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <p className="font-semibold text-foreground">{meta.title}</p>
      {meta.emailChip && <SwapCopyEmailChip label={meta.emailChip.label} email={meta.emailChip.email} />}
      <Button type="button" size="sm" disabled={busy} onClick={handleAdvance} className="w-full text-xs">
        {busy ? "Updating..." : meta.button}
      </Button>
    </div>
  );
}
