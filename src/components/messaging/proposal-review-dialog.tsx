"use client";

import { useState } from "react";
import { Check, User, Users, X } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatTransactionTypeLabel } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MidmanProfileDialog } from "@/components/midman/midman-profile-dialog";
import type { ActiveProposalView } from "./use-midman-proposal";

import type { ProposalChangeFocus } from "@/types/messaging";
export type { ProposalChangeFocus };

interface ProposalReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposal: ActiveProposalView;
  currentUserId: string;
  busy: boolean;
  onRespond: (decision: "ACCEPT" | "REJECT") => Promise<void>;
  onRequestChange: (focus: ProposalChangeFocus) => void;
}

export function ProposalReviewDialog({
  open,
  onOpenChange,
  proposal,
  currentUserId,
  busy,
  onRespond,
  onRequestChange,
}: ProposalReviewDialogProps) {
  const [profileMidmanId, setProfileMidmanId] = useState<string | null>(null);
  const myRole = proposal.buyerId === currentUserId ? "Buyer" : "Seller";

  async function handleAction(decision: "ACCEPT" | "REJECT") {
    await onRespond(decision);
    onOpenChange(false);
  }

  function handleChange(focus: ProposalChangeFocus) {
    onOpenChange(false);
    onRequestChange(focus);
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Check Midman Proposal</DialogTitle>
          <DialogDescription>
            Verify the assigned roles, agreed price, and midman before confirming.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
            <div>
              <p className="text-[11px] text-muted-foreground">Midman</p>
              <p className="text-sm font-semibold text-foreground">{proposal.midmanName}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" onClick={() => setProfileMidmanId(proposal.midmanProfileId)} className="h-7 gap-1 px-2 text-[11px]">
                <User className="h-3 w-3" />View Profile
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => handleChange("midman")} className="h-7 px-2 text-[11px] text-cta hover:text-cta">
                Request Change
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <div>
                <p className="text-[11px] text-muted-foreground">Type</p>
                <p className="text-xs font-semibold sm:text-sm">{formatTransactionTypeLabel(proposal.transactionType)}</p>
              </div>
              {proposal.transactionType !== "ACCOUNT_SWAP" && (
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    {proposal.transactionType === "SWAP_WITH_CASH" ? "Add Cash" : "Agreed Price"}
                  </p>
                  <p className="text-xs font-semibold sm:text-sm">
                    {proposal.agreedPriceCentavos !== null ? formatPhpFromCentavos(proposal.agreedPriceCentavos) : "TBD"}
                  </p>
                </div>
              )}
              <div>
                <p className="text-[11px] text-muted-foreground">Midman Fee</p>
                <p className="text-xs font-semibold text-cta sm:text-sm">
                  {proposal.midmanFeeCentavos !== null ? formatPhpFromCentavos(proposal.midmanFeeCentavos) : "TBD"}
                </p>
              </div>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => handleChange(proposal.transactionType === "ACCOUNT_SWAP" ? "type" : "price")} className="ml-auto h-7 shrink-0 px-1.5 text-[11px] text-cta hover:text-cta">
              Request Change
            </Button>
          </div>

          {proposal.transactionType !== "ACCOUNT_SWAP" && (
            <div className="space-y-2 rounded-lg border border-cta/50 bg-cta/5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Users className="h-3.5 w-3.5 text-cta" />
                  Check Roles (You are {proposal.transactionType === "SWAP_WITH_CASH" ? (myRole === "Buyer" ? "Adding Cash" : "Receiving Cash") : myRole})
                </p>
                {proposal.transactionType === "SWAP_WITH_CASH" && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleChange("role")} className="h-7 px-2 text-[11px] text-cta hover:text-cta">
                    Request Change
                  </Button>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{proposal.transactionType === "SWAP_WITH_CASH" ? "Adding Cash" : "Buyer"}</span>
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  {proposal.buyerId === currentUserId && <Badge className="text-[10px]">You</Badge>}
                  {proposal.buyerName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{proposal.transactionType === "SWAP_WITH_CASH" ? "Receiving Cash" : "Seller"}</span>
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  {proposal.sellerId === currentUserId && <Badge className="text-[10px]">You</Badge>}
                  {proposal.sellerName}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="flex-1 gap-1.5" disabled={busy} onClick={() => handleAction("REJECT")}>
            <X className="h-4 w-4" />Decline
          </Button>
          <Button type="button" className="flex-1 gap-1.5" disabled={busy} onClick={() => handleAction("ACCEPT")}>
            <Check className="h-4 w-4" />Confirm &amp; Accept
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    <MidmanProfileDialog
      midmanId={profileMidmanId}
      onOpenChange={(next) => { if (!next) setProfileMidmanId(null); }}
    />
    </>
  );
}
