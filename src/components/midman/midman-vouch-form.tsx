"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { createReviewAction } from "@/app/actions/trust";
import { Button } from "@/components/ui/button";

export interface EligibleVouchTransaction {
  id: string;
  listingTitle: string;
  completedAt: string | null;
}

interface MidmanVouchFormProps {
  midmanName: string;
  eligibleTransactions: EligibleVouchTransaction[];
}

export function MidmanVouchForm({ midmanName, eligibleTransactions }: MidmanVouchFormProps) {
  const router = useRouter();
  const [selectedTxId, setSelectedTxId] = useState(eligibleTransactions[0]?.id ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  if (eligibleTransactions.length === 0) return null;

  const activeTxId = eligibleTransactions.some((t) => t.id === selectedTxId)
    ? selectedTxId
    : eligibleTransactions[0].id;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error("Please select a star rating (1 to 5).");
      return;
    }
    setBusy(true);
    const res = await createReviewAction({
      transactionId: activeTxId,
      rating,
      comment,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Vouch submitted for ${midmanName}.`);
    setRating(0);
    setComment("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-cta/30 bg-muted/20 p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 font-semibold text-foreground">
          Leave a Vouch for {midmanName}
        </p>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {eligibleTransactions.length} {eligibleTransactions.length === 1 ? "trade" : "trades"} left to vouch
        </span>
      </div>

      {eligibleTransactions.length > 1 ? (
        <select
          aria-label="Select completed transaction"
          value={activeTxId}
          onChange={(e) => setSelectedTxId(e.target.value)}
          className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
        >
          {eligibleTransactions.map((tx) => (
            <option key={tx.id} value={tx.id}>
              {tx.listingTitle}
              {tx.completedAt ? ` (${new Date(tx.completedAt).toLocaleDateString()})` : ""}
            </option>
          ))}
        </select>
      ) : (
        <p className="truncate text-[11px] text-muted-foreground">
          Completed deal: <span className="font-medium text-foreground">{eligibleTransactions[0].listingTitle}</span>
        </p>
      )}

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} aria-label={`Rate ${n} stars`} className="cursor-pointer p-1">
            <Star className={`h-5 w-5 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share your feedback on the midman and transaction (optional)."
        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs"
      />

      <Button type="submit" size="sm" disabled={busy || rating < 1} className="w-full sm:w-auto">
        {busy ? "Submitting..." : "Submit Vouch"}
      </Button>
    </form>
  );
}
