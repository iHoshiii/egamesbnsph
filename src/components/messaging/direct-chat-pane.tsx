"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Handshake } from "lucide-react";
import { queryKeys } from "@/lib/query-keys";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { ChatAvatar } from "./chat-avatar";
import { ChatRoom } from "./chat-room";
import { fetchChatRoom, type ChatRoomCache } from "./chat-message-helpers";
import { useMidmanProposal } from "./use-midman-proposal";
import { ChooseMidmanDialog, type VerifiedMidmanOption } from "./choose-midman-dialog";
import { DeleteConversationButton } from "./delete-conversation-button";
import { ProposalBanner } from "./proposal-banner";
import type { ProposalChangeFocus } from "./proposal-review-dialog";
import type { ConversationListItem } from "./conversation-read-badge";

interface DirectChatPaneProps {
  conversation: ConversationListItem;
  currentUserId: string;
  midmen: VerifiedMidmanOption[];
  initialCache?: ChatRoomCache | null;
  onMobileBack: () => void;
}

export function DirectChatPane({
  conversation,
  currentUserId,
  midmen,
  initialCache,
  onMobileBack,
}: DirectChatPaneProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [changeFocus, setChangeFocus] = useState<ProposalChangeFocus | null>(null);
  const { data: chatData } = useQuery({
    queryKey: queryKeys.chat(conversation.id),
    queryFn: () => fetchChatRoom(conversation.id),
    initialData: initialCache ?? undefined,
    staleTime: 60_000,
  });

  const { latestProposal, busy, propose, respond } = useMidmanProposal(
    conversation.id,
    initialCache ? (initialCache.latestProposal ?? null) : undefined,
    chatData?.latestProposal ?? null,
  );

  const isBuyer = chatData?.isBuyer ?? true;
  const listingId = chatData?.listing?.id ?? conversation.listingId;
  const listingTitle = chatData?.listing?.title ?? conversation.listingTitle;
  const listingPrice = chatData?.listing?.priceCentavos ?? conversation.listingPriceCentavos ?? 0;

  const canRespond =
    latestProposal?.status === "PENDING" &&
    latestProposal.proposedById !== currentUserId &&
    !(latestProposal.buyerAccepted && latestProposal.sellerAccepted);

  async function handleRespond(decision: "ACCEPT" | "REJECT") {
    if (!latestProposal || busy) return;
    try {
      await respond({ proposalId: latestProposal.id, decision });
      toast.success(decision === "ACCEPT" ? "Midman proposal accepted." : "Proposal declined.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to respond.");
    }
  }

  const acceptedTxId = latestProposal?.status === "ACCEPTED" ? latestProposal.transactionId : null;
  const pendingProposal = latestProposal?.status === "PENDING" ? latestProposal : null;
  const dialogPrice = pendingProposal?.agreedPriceCentavos ?? listingPrice;
  const dialogRole: "BUYER" | "SELLER" = pendingProposal
    ? (pendingProposal.buyerId === currentUserId) === (changeFocus !== "role")
      ? "BUYER"
      : "SELLER"
    : isBuyer ? "BUYER" : "SELLER";

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 md:hidden" onClick={onMobileBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <ChatAvatar id={conversation.otherId} name={conversation.otherName} avatarUrl={conversation.otherAvatarUrl} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{conversation.otherName}</p>
            {listingTitle && (
              <p className="truncate text-xs text-muted-foreground">
                {listingId ? <Link href={`/listings/${listingId}`} className="hover:underline">{listingTitle}</Link> : listingTitle}{" "}
                ({formatPhpFromCentavos(listingPrice)})
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!acceptedTxId && !canRespond && (
            <Button type="button" size="sm" variant={latestProposal?.status === "PENDING" ? "secondary" : "default"} disabled={busy || midmen.length === 0} onClick={() => { setChangeFocus(null); setDialogOpen(true); }} className="gap-1 px-2.5 text-xs sm:gap-1.5 sm:px-3">
              <Handshake className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />{latestProposal?.status === "PENDING" ? "Change Midman" : "Choose Midman"}
            </Button>
          )}
          <DeleteConversationButton conversationId={conversation.id} currentUserId={currentUserId} onDeleted={onMobileBack} />
        </div>
      </div>

      {latestProposal && (
        <ProposalBanner
          proposal={latestProposal}
          currentUserId={currentUserId}
          canRespond={canRespond}
          busy={busy}
          reviewOpen={reviewOpen}
          onReviewOpenChange={setReviewOpen}
          onRespond={handleRespond}
          onRequestChange={(focus) => { setChangeFocus(focus); setDialogOpen(true); }}
        />
      )}

      <ChatRoom
        key={conversation.id}
        conversationId={conversation.id}
        currentUserId={currentUserId}
        initialCache={initialCache}
        lockedRedirect={acceptedTxId ? { href: `/transactions/${acceptedTxId}`, label: "Go to Transaction Room" } : null}
        className="h-full min-h-0 flex-1 overflow-hidden rounded-none border-0"
      />

      {dialogOpen && (
        <ChooseMidmanDialog
          open={dialogOpen}
          onOpenChange={(next) => { setDialogOpen(next); if (!next) setChangeFocus(null); }}
          listingPriceCentavos={dialogPrice}
          defaultRole={dialogRole}
          originalRole={pendingProposal ? (pendingProposal.buyerId === currentUserId ? "BUYER" : "SELLER") : undefined}
          initialMidmanId={pendingProposal?.midmanProfileId} initialType={pendingProposal?.transactionType} initialFocus={changeFocus}
          midmen={midmen} busy={busy} isUpdating={Boolean(pendingProposal)}
          onBack={changeFocus ? () => { setDialogOpen(false); setChangeFocus(null); setReviewOpen(true); } : undefined}
          onPropose={propose}
        />
      )}
    </div>
  );
}
