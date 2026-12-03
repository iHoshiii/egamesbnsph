"use client";

import { PaymentRecordCard, type PaymentItem } from "./payment-record-card";

interface MidmanVerifyBarProps {
  payments: PaymentItem[];
  onMutated: () => void;
}

export function MidmanVerifyBar({ payments, onMutated }: MidmanVerifyBarProps) {
  const pending = payments.filter((p) => p.status === "SUBMITTED");
  if (pending.length === 0) return null;
  const isMulti = pending.length > 1;

  return (
    <div className="border-t border-border bg-card/95 px-2.5 py-2 sm:px-4 sm:py-2.5">
      <div className={isMulti ? "grid grid-cols-2 gap-1.5 sm:gap-2.5" : "grid grid-cols-1"}>
        {pending.map((payment) => (
          <PaymentRecordCard
            key={payment.id}
            payment={payment}
            isMidman
            compact={isMulti}
            onMutated={onMutated}
          />
        ))}
      </div>
    </div>
  );
}
