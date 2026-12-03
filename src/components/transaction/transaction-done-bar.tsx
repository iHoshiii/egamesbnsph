"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { markTransactionDoneAction } from "@/app/actions/transaction";
import { Button } from "@/components/ui/button";

interface TransactionDoneBarProps {
  transactionId: string;
  isBuyer: boolean;
  buyerApproved: boolean;
  sellerApproved: boolean;
  onMutated: () => void;
}

export function TransactionDoneBar({
  transactionId,
  isBuyer,
  buyerApproved,
  sellerApproved,
  onMutated,
}: TransactionDoneBarProps) {
  const [busy, setBusy] = useState(false);
  const myConfirmed = isBuyer ? buyerApproved : sellerApproved;
  const count = Number(buyerApproved) + Number(sellerApproved);
  const waitingFor = isBuyer ? "seller" : "buyer";

  async function handleDone() {
    setBusy(true);
    const res = await markTransactionDoneAction(transactionId);
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success(
      res.completed
        ? "Transaction completed!"
        : count + 1 >= 2
          ? "Both confirmed! Seller can now enter payout details."
          : `Marked as done (1/2). Waiting for ${waitingFor} to confirm.`,
    );
    onMutated();
  }

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2.5 text-xs sm:px-4">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-foreground">
          Mark Transaction Done ({count}/2 confirmed)
        </p>
        <p className="text-muted-foreground">
          {myConfirmed
            ? `You confirmed. Waiting for the ${waitingFor} to mark it done.`
            : "Both buyer and seller must confirm once the account is handed over."}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        disabled={busy || myConfirmed}
        onClick={handleDone}
        className="shrink-0 gap-1.5"
      >
        <CheckCircle2 className="h-4 w-4" />
        {myConfirmed ? "Confirmed" : busy ? "Confirming..." : "Transaction Done"}
      </Button>
    </div>
  );
}
