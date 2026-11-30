"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMidmanProposal, type ActiveProposalView } from "./use-midman-proposal";

export type { ActiveProposalView };

export interface VerifiedMidmanOption {
  id: string;
  displayName: string;
  feeDescription: string;
  availabilityStatus: string;
}

interface MidmanProposalPanelProps {
  conversationId: string;
  currentUserId: string;
  isBuyer: boolean;
  midmen: VerifiedMidmanOption[];
  latestProposal: ActiveProposalView | null;
}

export function MidmanProposalPanel({
  conversationId,
  currentUserId,
  isBuyer,
  midmen,
  latestProposal: initialProposal,
}: MidmanProposalPanelProps) {
  const { latestProposal, busy, propose, respond } = useMidmanProposal(
    conversationId,
    initialProposal,
  );
  const [selectedId, setSelectedId] = useState(midmen[0]?.id ?? "");

  async function handlePropose(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || busy) return;
    try {
      await propose(selectedId);
      toast.success("Midman proposed. Waiting for the other party.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to propose midman.");
    }
  }

  async function handleRespond(decision: "ACCEPT" | "REJECT") {
    if (!latestProposal || busy) return;
    try {
      await respond({ proposalId: latestProposal.id, decision });
      toast.success(
        decision === "ACCEPT" ? "Midman proposal accepted." : "Proposal rejected.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to respond.");
    }
  }

  const userAlreadyAccepted = latestProposal
    ? isBuyer
      ? latestProposal.buyerAccepted
      : latestProposal.sellerAccepted
    : false;
  const canRespond =
    latestProposal?.status === "PENDING" &&
    latestProposal.proposedById !== currentUserId &&
    !userAlreadyAccepted;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Midman Selection
        </CardTitle>
        <CardDescription>
          Both buyer and seller must agree on the same verified midman.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {latestProposal && (
          <div className="space-y-3 rounded-lg border bg-muted/40 p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{latestProposal.midmanName}</span>
              <Badge variant={latestProposal.status === "ACCEPTED" ? "default" : "secondary"}>
                {latestProposal.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{latestProposal.midmanFee}</p>
            <div className="flex gap-2 text-xs">
              <Badge variant={latestProposal.buyerAccepted ? "default" : "outline"}>
                Buyer {latestProposal.buyerAccepted ? "Accepted" : "Pending"}
              </Badge>
              <Badge variant={latestProposal.sellerAccepted ? "default" : "outline"}>
                Seller {latestProposal.sellerAccepted ? "Accepted" : "Pending"}
              </Badge>
            </div>
            {canRespond && (
              <div className="flex gap-2 pt-1">
                <Button size="sm" className="flex-1 gap-1" disabled={busy} onClick={() => handleRespond("ACCEPT")}>
                  <Check className="h-3.5 w-3.5" />Accept
                </Button>
                <Button size="sm" variant="outline" className="flex-1 gap-1" disabled={busy} onClick={() => handleRespond("REJECT")}>
                  <X className="h-3.5 w-3.5" />Reject
                </Button>
              </div>
            )}
            {latestProposal.status === "ACCEPTED" && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Mutual agreement complete. Your transaction room is ready.
                </p>
                {latestProposal.transactionId && (
                  <Link href={`/transactions/${latestProposal.transactionId}`} className="block">
                    <Button size="sm" className="w-full">Open Transaction Room</Button>
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {latestProposal?.status !== "ACCEPTED" && (
          <form onSubmit={handlePropose} className="space-y-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
            >
              {midmen.map((mm) => (
                <option key={mm.id} value={mm.id}>
                  {mm.displayName} ({mm.availabilityStatus})
                </option>
              ))}
            </select>
            <Button type="submit" className="w-full" variant="secondary" disabled={busy || !selectedId}>
              {latestProposal?.status === "PENDING" ? "Propose Different Midman" : "Propose Midman"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
