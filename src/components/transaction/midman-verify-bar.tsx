"use client";

import { PaymentRecordCard, type PaymentItem } from "./payment-record-card";

interface MidmanVerifyBarProps {
  payments: PaymentItem[];
  onMutated: () => void;
}

export function MidmanVerifyBar({ payments, onMutated }: MidmanVerifyBarProps) {
  const pending = payments.filter((p) => p.status === "SUBMITTED");
  if (pending.length === 0) return null;

  return (
    <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3">
      {pending.map((payment) => (
        <PaymentRecordCard
          key={payment.id}
          payment={payment}
          isMidman
          onMutated={onMutated}
        />
      ))}
    </div>
  );
}
