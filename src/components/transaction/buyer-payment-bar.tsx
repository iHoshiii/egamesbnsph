"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatPaymentMethodLabels, sortPaymentMethods } from "@/lib/utils/midman-fee";
import { getPaymentDisplayText } from "@/lib/constants/payment-brands";
import { BuyerPaymentDialog } from "./buyer-payment-dialog";
import { PaymentBrandLogo } from "./payment-brand-logo";
import type { PaymentMethodItem } from "./payment-method-viewer";

interface BuyerPaymentBarProps {
  transactionId: string;
  currentUserId: string;
  expectedAmountCentavos: number;
  purpose?: "ESCROW" | "SELLER_FEE";
  methods: PaymentMethodItem[];
  onSubmitted: () => void;
}

export function BuyerPaymentBar({
  transactionId,
  currentUserId,
  expectedAmountCentavos,
  purpose = "ESCROW",
  methods,
  onSubmitted,
}: BuyerPaymentBarProps) {
  const [selectedId, setSelectedId] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (methods.length === 0 || submitted) return null;

  const sorted = sortPaymentMethods(methods);
  const labels = formatPaymentMethodLabels(sorted);
  const selected = sorted.find((m) => m.id === selectedId && m.isActive !== false) ?? null;
  const selectedLabel = selected ? (labels.get(selected.id) ?? selected.methodName) : "";

  return (
    <div className="space-y-3 border-t border-border bg-card/95 px-4 py-3.5">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Wallet className="h-4 w-4 text-cta" />
        <span>Choose payment method ({formatPhpFromCentavos(expectedAmountCentavos)})</span>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
        {sorted.map((pm) => {
          const label = labels.get(pm.id) ?? pm.methodName;
          const displayText = getPaymentDisplayText(label, pm.methodName);
          const unavailable = pm.isActive === false;
          return (
            <button
              key={pm.id}
              type="button"
              disabled={unavailable}
              aria-label={unavailable ? `${label} (Unavailable)` : label}
              onClick={() => !unavailable && setSelectedId(pm.id)}
              className="flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-border bg-muted/40 px-4 text-sm font-semibold text-foreground transition hover:border-cta hover:bg-muted/80 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-border disabled:hover:bg-muted/40 disabled:active:scale-100"
            >
              <span className="inline-flex items-center gap-2">
                <PaymentBrandLogo methodName={pm.methodName} size="lg" />
                {displayText && <span>{displayText}</span>}
              </span>
              {unavailable && <span className="text-[10px] font-medium text-destructive">Unavailable</span>}
            </button>
          );
        })}
      </div>

      <BuyerPaymentDialog
        method={selected}
        methodLabel={selectedLabel}
        transactionId={transactionId}
        currentUserId={currentUserId}
        expectedAmountCentavos={expectedAmountCentavos}
        purpose={purpose}
        onClose={() => setSelectedId("")}
        onSubmitted={() => { setSubmitted(true); onSubmitted(); }}
      />
    </div>
  );
}
