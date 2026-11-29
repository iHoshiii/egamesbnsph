"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, ExternalLink, X } from "lucide-react";
import { verifyPaymentAction } from "@/app/actions/transaction";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface PaymentItem {
  id: string;
  purpose: "ESCROW" | "SELLER_FEE";
  paymentMethodLabel: string | null;
  amountCentavos: number;
  status: string;
  referenceNumber: string | null;
  signedReceiptUrl: string | null;
}

export function PaymentRecordCard({
  payment,
  isMidman,
  onMutated,
}: {
  payment: PaymentItem;
  isMidman: boolean;
  onMutated: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleVerify(decision: "VERIFIED" | "REJECTED") {
    setBusy(true);
    const res = await verifyPaymentAction({
      paymentId: payment.id,
      decision,
      notes: notes || undefined,
    });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success(decision === "VERIFIED" ? "Payment verified." : "Payment rejected.");
    onMutated();
  }

  return (
    <div className="space-y-2 rounded-lg border p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold">{formatPhpFromCentavos(payment.amountCentavos)}</span>
          <Badge variant="outline" className="text-[10px]">
            {payment.purpose === "SELLER_FEE" ? "Seller Fee" : "Escrow"}
          </Badge>
        </div>
        <Badge variant={payment.status === "VERIFIED" ? "default" : "secondary"}>
          {payment.status}
        </Badge>
      </div>
      {payment.paymentMethodLabel && (
        <p className="text-muted-foreground">Method: {payment.paymentMethodLabel}</p>
      )}
      <p className="text-muted-foreground">Ref: {payment.referenceNumber ?? "None"}</p>
      {payment.signedReceiptUrl && (
        <a href={payment.signedReceiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
          View Private Receipt <ExternalLink className="h-3 w-3" />
        </a>
      )}
      {isMidman && payment.status === "SUBMITTED" && (
        <div className="space-y-2 border-t pt-2">
          <Input placeholder="Optional verification notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="h-8 text-xs" />
          <div className="flex gap-2">
            <Button size="sm" className="flex-1 gap-1" disabled={busy} onClick={() => handleVerify("VERIFIED")}>
              <Check className="h-3.5 w-3.5" />Verify
            </Button>
            <Button size="sm" variant="destructive" className="flex-1 gap-1" disabled={busy} onClick={() => handleVerify("REJECTED")}>
              <X className="h-3.5 w-3.5" />Reject
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
