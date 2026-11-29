"use client";

import { useState } from "react";
import { Check, Copy, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export interface PaymentMethodItem {
  id: string;
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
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
  const selected = methods.find((m) => m.id === selectedId) ?? null;
  const qrImage = selected?.qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={selected.qrCodeUrl}
      alt={`${selected.methodName} QR code`}
      className="h-44 w-44 rounded-lg bg-white object-contain p-2 shadow-xs"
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
        {methods.map((pm) => {
          const active = pm.id === selectedId;
          return (
            <Button
              key={pm.id}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              onClick={() => onSelect(pm.id)}
              className="gap-1.5 text-xs"
            >
              <QrCode className="h-3.5 w-3.5" />
              {pm.methodName}
            </Button>
          );
        })}
      </div>

      {selected && (
        <div className="space-y-2.5 rounded-lg border border-cta/50 bg-muted/30 p-3 text-xs">
          {qrImage ? (
            <div className="flex flex-col items-center gap-1.5">
              {qrImage}
              <span className="text-[11px] text-muted-foreground">
                Scan {selected.methodName} QR or use the manual number below
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              No QR code uploaded for {selected.methodName}. Send manually using the number below.
            </p>
          )}

          <div className="flex items-center justify-between gap-2 rounded-md border bg-card px-2.5 py-2">
            <div className="min-w-0">
              <p className="font-semibold text-foreground">
                {selected.methodName} · {selected.accountName}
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
        </div>
      )}
    </div>
  );
}
