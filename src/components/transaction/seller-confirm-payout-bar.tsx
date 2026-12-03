"use client";

import { useState } from "react";
import { toast } from "sonner";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { postTransactionAction } from "@/lib/transaction-action-client";
import { Button } from "@/components/ui/button";

interface SellerConfirmPayoutBarProps {
  transactionId: string;
  payoutCentavos: number;
  onConfirmed: () => void;
}

export function SellerConfirmPayoutBar({
  transactionId,
  payoutCentavos,
  onConfirmed,
}: SellerConfirmPayoutBarProps) {
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    const res = await postTransactionAction({ action: "confirm_payout", transactionId });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Payment received confirmed. Transaction completed!");
    onConfirmed();
  }

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2.5 text-xs sm:px-4">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-foreground">
          Confirm Payout Received ({formatPhpFromCentavos(payoutCentavos)})
        </p>
        <p className="text-muted-foreground">
          Check the midman&apos;s receipt in chat and confirm once you receive the money.
        </p>
      </div>
      <Button type="button" size="sm" disabled={busy} onClick={handleConfirm} className="shrink-0">
        {busy ? "Confirming..." : "Payment Received"}
      </Button>
    </div>
  );
}
