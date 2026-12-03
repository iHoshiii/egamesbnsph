"use client";

import { useRef, useState } from "react";
import { QrCode, Send, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { uploadChatPhoto } from "@/lib/utils/chat-image";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { submitSellerPayoutAction } from "@/app/actions/transaction-payout";
import { PAYMENT_TYPE_PRESETS } from "@/components/dashboard/midman-payment-method-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SellerPayoutBarProps {
  transactionId: string;
  currentUserId: string;
  payoutCentavos: number;
  onSubmitted: () => void;
}

export function SellerPayoutBar({
  transactionId,
  currentUserId,
  payoutCentavos,
  onSubmitted,
}: SellerPayoutBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [methodName, setMethodName] = useState<string>(PAYMENT_TYPE_PRESETS[0]);
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!qrFile && accountNumber.trim().length < 3) {
      toast.error("Enter your account number or upload your QR photo.");
      return;
    }
    setBusy(true);
    try {
      const qrCodeUrl = qrFile ? await uploadChatPhoto(currentUserId, qrFile) : null;
      const res = await submitSellerPayoutAction({
        transactionId,
        methodName,
        accountName,
        accountNumber,
        qrCodeUrl,
      });
      if (res.error) throw new Error(res.error);
      toast.success("Payout details sent to the midman.");
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send payout details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <div className="flex items-center gap-2 font-semibold text-foreground">
        <Wallet className="h-4 w-4 text-cta" />
        <span>Your Payout Details ({formatPhpFromCentavos(payoutCentavos)})</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <select
          aria-label="Payout method"
          value={methodName}
          onChange={(e) => setMethodName(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
        >
          {PAYMENT_TYPE_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Account Name" className="h-9 text-xs" />
        <Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Account / Mobile No." className="h-9 text-xs" />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => { setQrFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
            className="hidden"
          />
          <Button type="button" variant="outline" size="sm" className="h-8 min-w-0 max-w-full gap-1.5 text-xs" onClick={() => fileRef.current?.click()}>
            <QrCode className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{qrFile ? qrFile.name : "Upload QR (optional)"}</span>
          </Button>
          {qrFile && (
            <button type="button" onClick={() => setQrFile(null)} aria-label="Remove QR" className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <Button type="submit" size="sm" disabled={busy} className="shrink-0 gap-1.5">
          <Send className="h-3.5 w-3.5" />
          {busy ? "Sending..." : "Send Payout Details"}
        </Button>
      </div>
    </form>
  );
}
