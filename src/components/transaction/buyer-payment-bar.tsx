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
    <div className="space-y-2 border-t border-border bg-card/95 px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm">
        <Wallet className="h-4 w-4 shrink-0 text-cta" />
        <span className="truncate">Choose payment method ({formatPhpFromCentavos(expectedAmountCentavos)})</span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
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
              className="flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-border bg-muted/40 px-2.5 text-xs font-semibold text-foreground transition hover:border-cta hover:bg-muted/80 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-border disabled:hover:bg-muted/40 disabled:active:scale-100 sm:h-12 sm:px-3 sm:text-sm"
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
