"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { TransactionTypeValue } from "@/types/payment";

const TYPE_OPTS: { id: TransactionTypeValue; label: string }[] = [
  { id: "DIRECT_BUY", label: "Direct Buy" },
  { id: "ACCOUNT_SWAP", label: "Account Swap" },
  { id: "SWAP_WITH_CASH", label: "Swap + Cash" },
];

export function TransactionTypeSelector({
  value,
  disabled,
  onChange,
}: {
  value: TransactionTypeValue | null;
  disabled: boolean;
  onChange: (next: TransactionTypeValue) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">Transaction Type{!value && <span className="text-destructive"> *</span>}</Label>
      <div className="grid grid-cols-3 gap-1.5">
        {TYPE_OPTS.map((opt) => (
          <Button
            key={opt.id}
            type="button"
            size="sm"
            disabled={disabled}
            variant={value === opt.id ? "default" : "outline"}
            onClick={() => onChange(opt.id)}
            className="h-8 px-2 text-xs"
          >
            {opt.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
