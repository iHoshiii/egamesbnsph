"use client";

import { ClipboardCheck, Handshake, X } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatTransactionTypeLabel } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProposalReviewDialog, type ProposalChangeFocus } from "./proposal-review-dialog";
import type { ActiveProposalView } from "./use-midman-proposal";

interface ProposalBannerProps {
  proposal: ActiveProposalView;
  currentUserId: string;
  canRespond: boolean;
  busy: boolean;
  reviewOpen: boolean;
  onReviewOpenChange: (open: boolean) => void;
  onRespond: (decision: "ACCEPT" | "REJECT") => Promise<void>;
  onRequestChange: (focus: ProposalChangeFocus) => void;
}

export function ProposalBanner({
  proposal,
  currentUserId,
  canRespond,
  busy,
  reviewOpen,
  onReviewOpenChange,
  onRespond,
  onRequestChange,
}: ProposalBannerProps) {
  const myRole = proposal.buyerId === currentUserId ? "Buyer" : "Seller";

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2 text-xs sm:px-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <Handshake className="h-3.5 w-3.5 text-cta" />
          <span className="font-semibold">{proposal.midmanName}</span>
          <Badge variant={proposal.status === "ACCEPTED" ? "default" : "secondary"} className="text-[10px]">
            {proposal.status === "REJECTED" ? "DECLINED" : proposal.status}
          </Badge>
          <Badge variant="outline" className="text-[10px]">
            {formatTransactionTypeLabel(proposal.transactionType)}
          </Badge>
          {proposal.midmanFeeCentavos !== null && (
            <span className="text-muted-foreground">
              {proposal.transactionType !== "ACCOUNT_SWAP" && proposal.agreedPriceCentavos !== null
                ? `${formatPhpFromCentavos(proposal.agreedPriceCentavos)} · `
                : ""}
              Fee {formatPhpFromCentavos(proposal.midmanFeeCentavos)}
            </span>
          )}
          {proposal.transactionType !== "ACCOUNT_SWAP" && (
            <Badge variant="outline" className="text-[10px]">
              Your role: {proposal.transactionType === "SWAP_WITH_CASH" ? (myRole === "Buyer" ? "Adding Cash" : "Receiving Cash") : myRole}
            </Badge>
          )}
        </div>
        {canRespond && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              size="sm"
              className="h-7 gap-1 px-2.5 text-xs"
              disabled={busy}
              onClick={() => onReviewOpenChange(true)}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />Check
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1 px-2.5 text-xs"
              disabled={busy}
              onClick={() => onRespond("REJECT")}
            >
              <X className="h-3 w-3" />Decline
            </Button>
          </div>
        )}
      </div>

      {canRespond && (
        <ProposalReviewDialog
          open={reviewOpen}
          onOpenChange={onReviewOpenChange}
          proposal={proposal}
          currentUserId={currentUserId}
          busy={busy}
          onRespond={onRespond}
          onRequestChange={onRequestChange}
        />
      )}
    </>
  );
}
