"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const PAYMENT_TYPE_PRESETS = ["GCash", "MariBank", "GoTyme", "Maya", "BDO", "BPI"] as const;

export interface PaymentMethodRowData {
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
  isActive: boolean;
}

interface MidmanPaymentMethodRowProps {
  row: PaymentMethodRowData;
  uploading: boolean;
  canDelete: boolean;
  onUpdate: (patch: Partial<PaymentMethodRowData>) => void;
  onUploadQr: (file: File | null) => void;
  onDelete: () => void;
}

export function MidmanPaymentMethodRow({
  row, uploading, canDelete, onUpdate, onUploadQr, onDelete,
}: MidmanPaymentMethodRowProps) {
  const qrPreview = row.qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={row.qrCodeUrl} alt={`${row.methodName} QR`} className="h-14 w-14 rounded-md border bg-white object-contain p-1" />
  ) : null;

  return (
    <div className={`space-y-2 rounded-lg border p-3 ${row.isActive ? "bg-muted/20" : "border-destructive/30 bg-muted/10 opacity-75"}`}>
      <div className="grid gap-2 sm:grid-cols-12">
        <select
          aria-label="Payment type"
          value={row.methodName}
          onChange={(e) => onUpdate({ methodName: e.target.value })}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:col-span-4"
        >
          {PAYMENT_TYPE_PRESETS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <Input
          value={row.accountNumberMasked}
          onChange={(e) => onUpdate({ accountNumberMasked: e.target.value })}
          placeholder="Manual number / details (optional if QR)"
          className="h-9 text-xs sm:col-span-4"
        />
        <Input
          value={row.accountName}
          onChange={(e) => onUpdate({ accountName: e.target.value })}
          placeholder="Account Name (optional)"
          className="h-9 text-xs sm:col-span-3"
        />
        <Button
          type="button" variant="ghost" size="icon"
          className="h-9 w-9 text-muted-foreground hover:text-destructive sm:col-span-1"
          disabled={!canDelete}
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          {qrPreview}
          <Input
            type="file" accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(e) => onUploadQr(e.target.files?.[0] ?? null)}
            className="h-8 max-w-xs text-xs"
          />
          {row.qrCodeUrl && (
            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => onUpdate({ qrCodeUrl: null })}>
              Remove Photo
            </Button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onUpdate({ isActive: !row.isActive })}
          className={`h-7 rounded-md border px-2.5 text-xs font-medium transition ${
            row.isActive
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
              : "border-destructive/40 bg-destructive/15 text-destructive hover:bg-destructive/25"
          }`}
        >
          {row.isActive ? "Available" : "Unavailable"}
        </button>
      </div>
    </div>
  );
}
