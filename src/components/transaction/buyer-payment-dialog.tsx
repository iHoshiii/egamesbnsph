"use client";

import { useState } from "react";
import { ArrowLeft, Check, Copy, Hash, QrCode } from "lucide-react";
import { toast } from "sonner";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { getPaymentDisplayText } from "@/lib/constants/payment-brands";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BuyerReceiptForm } from "./buyer-receipt-form";
import { PaymentBrandLogo } from "./payment-brand-logo";
import type { PaymentMethodItem } from "./payment-method-viewer";

interface BuyerPaymentDialogProps {
  method: PaymentMethodItem | null;
  methodLabel: string;
  transactionId: string;
  currentUserId: string;
  expectedAmountCentavos: number;
  purpose?: "ESCROW" | "SELLER_FEE";
  onClose: () => void;
  onSubmitted: () => void;
}

export function BuyerPaymentDialog({
  method, methodLabel, transactionId, currentUserId, expectedAmountCentavos, purpose = "ESCROW", onClose, onSubmitted,
}: BuyerPaymentDialogProps) {
  const [mode, setMode] = useState<"choose" | "qr" | "manual">("choose");
  const [copied, setCopied] = useState(false);

  const hasQr = Boolean(method?.qrCodeUrl);
  const hasManual = Boolean(method?.accountNumberMasked);
  const amountText = formatPhpFromCentavos(expectedAmountCentavos);
  const fullLabel = method?.accountName ? `${methodLabel} (${method.accountName})` : methodLabel;
  const qrImg = method?.qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={method.qrCodeUrl} alt={`${methodLabel} QR`} className="aspect-square w-full max-w-80 rounded-xl bg-white object-contain p-3 shadow-sm" />
  ) : null;

  function handleOpenChange(open: boolean) {
    if (!open) {
      setMode("choose");
      onClose();
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed. Please copy manually.");
    }
  }

  return (
    <Dialog open={Boolean(method)} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-lg">
        {method && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2.5 text-base">
                <PaymentBrandLogo methodName={method.methodName} />
                {getPaymentDisplayText(methodLabel, method.methodName) && (
                  <span>{getPaymentDisplayText(methodLabel, method.methodName)}</span>
                )}
              </DialogTitle>
              <DialogDescription>
                {mode === "choose" ? `Choose how to pay ${amountText}` : `Send ${amountText} and upload your receipt`}
              </DialogDescription>
            </DialogHeader>

            {mode === "choose" ? (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button" disabled={!hasQr} onClick={() => setMode("qr")}
                  className="flex flex-col items-center gap-2 rounded-xl border border-border bg-muted/40 p-5 text-center transition hover:border-cta hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <QrCode className="h-8 w-8 text-cta" />
                  <span className="text-sm font-semibold">QR Code</span>
                  <span className="text-xs text-muted-foreground">{hasQr ? "Scan QR photo" : "No QR uploaded"}</span>
                </button>
                <button
                  type="button" disabled={!hasManual} onClick={() => setMode("manual")}
                  className="flex flex-col items-center gap-2 rounded-xl border border-border bg-muted/40 p-5 text-center transition hover:border-cta hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Hash className="h-8 w-8 text-cta" />
                  <span className="text-sm font-semibold">Manual</span>
                  <span className="text-xs text-muted-foreground">{hasManual ? "Copy account number" : "No manual number"}</span>
                </button>
              </div>
            ) : (
              <div className="min-w-0 space-y-3">
                <Button type="button" variant="ghost" size="sm" onClick={() => setMode("choose")} className="h-7 gap-1 px-2 text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to QR / Manual
                </Button>

                {mode === "qr" && qrImg && (
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border bg-muted/30 p-3">
                    {qrImg}
                    {method.accountName && <p className="text-xs font-medium text-foreground">{method.accountName}</p>}
                  </div>
                )}

                {mode === "manual" && method.accountNumberMasked && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3 py-3">
                    <div className="min-w-0">
                      {method.accountName && <p className="text-sm font-semibold text-foreground">{method.accountName}</p>}
                      <p className="font-mono text-sm text-foreground">{method.accountNumberMasked}</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1" onClick={() => handleCopy(method.accountNumberMasked)}>
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                )}

                <BuyerReceiptForm
                  transactionId={transactionId}
                  currentUserId={currentUserId}
                  paymentMethodLabel={fullLabel}
                  expectedAmountCentavos={expectedAmountCentavos}
                  purpose={purpose}
                  onSuccess={() => { handleOpenChange(false); onSubmitted(); }}
                />
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
