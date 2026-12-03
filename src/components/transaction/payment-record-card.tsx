"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Eye, X } from "lucide-react";
import { postTransactionAction } from "@/lib/transaction-action-client";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import type { PaymentItem } from "@/types/payment";
export type { PaymentItem };

export function PaymentRecordCard({
  payment,
  isMidman,
  compact = false,
  onMutated,
}: {
  payment: PaymentItem;
  isMidman: boolean;
  compact?: boolean;
  onMutated: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const isPdf = Boolean(payment.signedReceiptUrl?.split("?")[0]?.toLowerCase().endsWith(".pdf"));
  const receiptImg = payment.signedReceiptUrl && !isPdf ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={payment.signedReceiptUrl} alt="Payment receipt" className="max-h-[75vh] w-full rounded-lg bg-black/40 object-contain" />
  ) : null;

  async function handleVerify(decision: "VERIFIED" | "REJECTED") {
    setBusy(true);
    const res = await postTransactionAction({
      action: "verify_payment",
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
    <div className={`min-w-0 rounded-lg border ${compact ? "space-y-1.5 p-2 text-[11px] sm:p-2.5 sm:text-xs" : "space-y-1.5 p-2.5 text-xs sm:p-3"}`}>
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="shrink-0 font-semibold">{formatPhpFromCentavos(payment.amountCentavos)}</span>
          {payment.payerName && (
            <span className="min-w-0 truncate text-muted-foreground">
              by <strong className="font-semibold text-foreground">{payment.payerName}</strong>
            </span>
          )}
          {payment.purpose === "SELLER_FEE" && (
            <Badge variant="outline" className="h-4 px-1 text-[9px] sm:text-[10px]">Seller Fee</Badge>
          )}
        </div>
        <Badge variant={payment.status === "VERIFIED" ? "default" : "secondary"} className={compact ? "hidden shrink-0 text-[10px] sm:inline-flex" : "shrink-0"}>
          {payment.status}
        </Badge>
      </div>
      {(payment.paymentMethodLabel || payment.signedReceiptUrl) && (
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate text-muted-foreground">
            {payment.paymentMethodLabel ? (compact ? payment.paymentMethodLabel : `Method: ${payment.paymentMethodLabel}`) : ""}
          </span>
          {payment.signedReceiptUrl && (
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-cta hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />{compact ? "Receipt" : "View Private Receipt"}
            </button>
          )}
        </div>
      )}
      {payment.referenceNumber && (
        <p className="truncate text-muted-foreground">Ref: {payment.referenceNumber}</p>
      )}
      {payment.signedReceiptUrl && (
        <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base">
                Payment Receipt{payment.payerName ? ` (${payment.payerName})` : ""} · {formatPhpFromCentavos(payment.amountCentavos)}
              </DialogTitle>
            </DialogHeader>
            {isPdf ? (
              <iframe src={payment.signedReceiptUrl} title="Payment receipt" className="h-[70vh] w-full rounded-lg border bg-white" />
            ) : (
              receiptImg
            )}
          </DialogContent>
        </Dialog>
      )}
      {isMidman && payment.status === "SUBMITTED" && (
        <div className="space-y-1.5 border-t pt-1.5">
          <Input placeholder={compact ? "Notes (optional)" : "Optional verification notes"} value={notes} onChange={(e) => setNotes(e.target.value)} className={compact ? "h-7 px-2 text-[11px] sm:h-8 sm:text-xs" : "h-8 text-xs"} />
          <div className="flex gap-1.5 sm:gap-2">
            <Button size="sm" className={compact ? "h-7 flex-1 gap-1 px-1.5 text-[11px] sm:h-8 sm:text-xs" : "flex-1 gap-1"} disabled={busy} onClick={() => handleVerify("VERIFIED")}>
              <Check className="h-3.5 w-3.5 shrink-0" />Verify
            </Button>
            <Button size="sm" variant="destructive" className={compact ? "h-7 flex-1 gap-1 px-1.5 text-[11px] sm:h-8 sm:text-xs" : "flex-1 gap-1"} disabled={busy} onClick={() => handleVerify("REJECTED")}>
              <X className="h-3.5 w-3.5 shrink-0" />Reject
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
