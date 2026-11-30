"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatPaymentMethodLabels, sortPaymentMethods } from "@/lib/utils/midman-fee";
import { getPaymentDisplayText } from "@/lib/constants/payment-brands";
import { PaymentBrandLogo } from "./payment-brand-logo";

export interface PaymentMethodItem {
  id: string;
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
  isActive?: boolean;
}

interface PaymentMethodViewerProps {
  methods: PaymentMethodItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function PaymentMethodViewer({
  methods,
  selectedId,
  onSelect,
}: PaymentMethodViewerProps) {
  const [copied, setCopied] = useState(false);
  const sorted = sortPaymentMethods(methods);
  const labels = formatPaymentMethodLabels(sorted);
  const selected = sorted.find((m) => m.id === selectedId && m.isActive !== false) ?? null;
  const qrImage = selected?.qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={selected.qrCodeUrl}
      alt={`${selected.methodName} QR code`}
      className="h-64 w-64 rounded-xl bg-white object-contain p-2.5 shadow-xs"
    />
  ) : null;

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Account number copied.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed. Please copy the number manually.");
    }
  }

  return (
    <div className="space-y-2.5">
      <Label className="text-xs">Choose Payment Method</Label>
      <div className="flex flex-wrap gap-1.5">
        {sorted.map((pm) => {
          const active = pm.id === selectedId;
          const label = labels.get(pm.id) ?? pm.methodName;
          const displayText = getPaymentDisplayText(label, pm.methodName);
          const unavailable = pm.isActive === false;
          return (
            <Button
              key={pm.id}
              type="button"
              size="sm"
              disabled={unavailable}
              aria-label={unavailable ? `${label} (Unavailable)` : label}
              variant={active ? "default" : "outline"}
              onClick={() => !unavailable && onSelect(pm.id)}
              className="gap-1.5 text-xs"
            >
              <PaymentBrandLogo methodName={pm.methodName} size="sm" />
              {displayText}
              {unavailable && <span className="text-[10px] text-destructive">(Unavailable)</span>}
            </Button>
          );
        })}
      </div>

      {selected && (
        <div className="space-y-2.5 rounded-lg border border-cta/50 bg-muted/30 p-3 text-xs">
          {qrImage && (
            <div className="flex flex-col items-center gap-1.5">
              {qrImage}
              {selected.accountNumberMasked && (
                <span className="text-[11px] text-muted-foreground">
                  Scan {labels.get(selected.id)} or use the manual number below
                </span>
              )}
            </div>
          )}

          {selected.accountNumberMasked && (
            <div className="flex items-center justify-between gap-2 rounded-md border bg-card px-2.5 py-2">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {labels.get(selected.id)}{selected.accountName ? ` · ${selected.accountName}` : ""}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {selected.accountNumberMasked}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 shrink-0 gap-1 px-2 text-xs"
                onClick={() => handleCopy(selected.accountNumberMasked)}
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
