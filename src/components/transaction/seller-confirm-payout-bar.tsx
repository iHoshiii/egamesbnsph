"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { confirmSellerPayoutReceivedAction } from "@/app/actions/transaction-payout";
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
    const res = await confirmSellerPayoutReceivedAction(transactionId);
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Payment received confirmed. Transaction completed!");
    onConfirmed();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <div className="space-y-0.5">
        <p className="font-semibold text-foreground">
          Confirm Payout Received ({formatPhpFromCentavos(payoutCentavos)})
        </p>
        <p className="text-muted-foreground">
          Check the midman&apos;s receipt in chat and confirm once you receive the money.
        </p>
      </div>
      <Button type="button" size="sm" disabled={busy} onClick={handleConfirm} className="gap-1.5">
        <CheckCircle2 className="h-4 w-4" />
        {busy ? "Confirming..." : "Payment Received"}
      </Button>
    </div>
  );
}
