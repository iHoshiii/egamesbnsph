"use client";

import { useState } from "react";
import { ArrowLeftRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { advanceSwapStepAction, voteSwapHoldAction } from "@/app/actions/swap-flow";
import { parseSwapFlowState } from "@/lib/utils/swap-flow";
import { Badge } from "@/components/ui/badge";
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
  const myRoleTag = isT1 ? "You: Trader 1 (Held Account)" : isT2 ? "You: Trader 2" : room.isMidman ? "Midman" : null;

  async function handleHoldVote(targetUserId: string) {
    setBusy(true);
    const res = await voteSwapHoldAction({ transactionId: room.id, targetUserId });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    onMutated();
  }

  async function handleAdvance() {
    setBusy(true);
    const res = await advanceSwapStepAction(room.id);
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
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
    const canAct = isMmStep ? room.isMidman : isT2;
    return (
      <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <ArrowLeftRight className="h-3.5 w-3.5 text-cta" />
            {isMmStep ? `Send hold email for ${t1Name} (Trader 1)` : "Send your email to receive Trader 1's held account"}
          </span>
          {myRoleTag && <Badge variant="secondary">{myRoleTag}</Badge>}
        </div>
        {canAct ? (
          <SwapEmailForm
            transactionId={room.id}
            placeholder={isMmStep ? "Enter midman email for Trader 1 to rebind" : "Enter your email address for rebinding"}
            buttonLabel={isMmStep ? "Send Hold Email" : "Send My Email"}
            onSubmitted={onMutated}
          />
        ) : (
          <p className="text-muted-foreground">
            {isMmStep
              ? `Waiting for ${room.midmanName} to send the hold email for ${t1Name} (Trader 1)...`
              : `Waiting for ${t2Name} (Trader 2) to send their email address...`}
          </p>
        )}
      </div>
    );
  }

  const stepMeta: Record<ConfirmStep, {
    canAct: boolean; title: string; button: string; waiting: string; emailChip?: { label: string; email: string } | null;
  }> = {
    T1_REBIND: {
      canAct: isT1, title: "Request rebind to the midman's hold email", button: "Confirm Rebind Requested",
      waiting: `Waiting for ${t1Name} (Trader 1) to request rebind to the midman's email...`,
      emailChip: state.midmanEmail ? { label: "Midman hold email", email: state.midmanEmail } : null,
    },
    MIDMAN_HOLD: {
      canAct: room.isMidman, title: `Verify ${t1Name}'s account is on hold`, button: "Confirm Account On Hold",
      waiting: `Waiting for ${room.midmanName} to confirm ${t1Name}'s account is on hold...`,
    },
    T2_SURRENDER: {
      canAct: isT2, title: `Surrender and bind your account directly to ${t1Name} (Trader 1)`, button: "Confirm Account Bound",
      waiting: `Waiting for ${t2Name} (Trader 2) to surrender and bind their account to ${t1Name}...`,
    },
    T1_CONFIRM: {
      canAct: isT1, title: `Check, secure, and confirm ${t2Name}'s account`, button: "Confirm Account Received",
      waiting: `Waiting for ${t1Name} (Trader 1) to inspect and confirm ${t2Name}'s account...`,
    },
    MIDMAN_RELEASE: {
      canAct: room.isMidman, title: `Release held account to ${t2Name} (Trader 2)`, button: "Confirm Account Released",
      waiting: `Waiting for ${room.midmanName} to rebind and release the held account to ${t2Name}...`,
      emailChip: state.trader2Email ? { label: "Trader 2 email", email: state.trader2Email } : null,
    },
    T2_CONFIRM: {
      canAct: isT2, title: "Check and secure the released account, then finish swap", button: "Confirm Transaction Done",
      waiting: `Waiting for ${t2Name} (Trader 2) to inspect the account and confirm transaction done...`,
    },
  };

  const meta = stepMeta[state.step];
  return (
    <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-cta" />{meta.title}
        </span>
        {myRoleTag && <Badge variant="secondary">{myRoleTag}</Badge>}
      </div>
      {meta.canAct ? (
        <div className="space-y-2">
          {meta.emailChip && <SwapCopyEmailChip label={meta.emailChip.label} email={meta.emailChip.email} />}
          <Button type="button" size="sm" disabled={busy} onClick={handleAdvance} className="w-full gap-1.5 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5" />{busy ? "Updating..." : meta.button}
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground">{meta.waiting}</p>
      )}
    </div>
  );
}
