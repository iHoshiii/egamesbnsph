"use client";

import { useState } from "react";
import { Check, CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";
import { uploadChatPhoto } from "@/lib/utils/chat-image";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { sendMidmanPayoutReceiptAction } from "@/app/actions/transaction-payout";
import { Button } from "@/components/ui/button";
import { PaymentBrandLogo } from "./payment-brand-logo";
import { ReceiptFilePicker } from "./receipt-file-picker";

interface MidmanPayoutBarProps {
  transactionId: string;
  currentUserId: string;
  fulfillmentNotes: string;
  payoutCentavos: number;
  onCompleted: () => void;
}

interface ParsedPayout {
  methodName: string;
  accountName?: string;
  accountNumber?: string;
}

function parsePayoutNotes(raw: string): ParsedPayout | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ParsedPayout>;
    if (typeof parsed.methodName === "string") return parsed as ParsedPayout;
    return null;
  } catch {
    return null;
  }
}

export function MidmanPayoutBar({
  transactionId,
  currentUserId,
  fulfillmentNotes,
  payoutCentavos,
  onCompleted,
}: MidmanPayoutBarProps) {
  const [copied, setCopied] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const payout = parsePayoutNotes(fulfillmentNotes);

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied account number.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed.");
    }
  }

  async function handleComplete() {
    if (!receiptFile) {
      toast.error("Please upload or capture your payout receipt first.");
      return;
    }
    setBusy(true);
    try {
      const receiptUrl = await uploadChatPhoto(currentUserId, receiptFile);
      const res = await sendMidmanPayoutReceiptAction({ transactionId, receiptUrl });
      if (res.error) throw new Error(res.error);
      toast.success("Payout receipt sent. Waiting for seller confirmation.");
      setReceiptFile(null);
      onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to complete payout.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5 border-t border-border bg-card/95 px-3 py-2.5 text-xs sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {payout && <PaymentBrandLogo methodName={payout.methodName} size="sm" />}
          <div className="min-w-0">
            <p className="font-semibold text-foreground">
              Release {formatPhpFromCentavos(payoutCentavos)} to Seller
              {payout?.accountName ? ` (${payout.accountName})` : ""}
            </p>
            {payout?.accountNumber && (
              <p className="font-mono text-muted-foreground">{payout.accountNumber}</p>
            )}
          </div>
        </div>
        {payout?.accountNumber && (
          <Button type="button" variant="outline" size="sm" className="h-8 shrink-0 gap-1 text-xs" onClick={() => handleCopy(payout.accountNumber!)}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
      </div>

      <ReceiptFilePicker file={receiptFile} onChange={setReceiptFile} />

      <Button type="button" size="sm" disabled={busy || !receiptFile} onClick={handleComplete} className="w-full gap-1.5">
        <CheckCircle2 className="h-4 w-4" />
        {busy ? "Uploading Receipt..." : "Send Payout Receipt"}
      </Button>
    </div>
  );
}
