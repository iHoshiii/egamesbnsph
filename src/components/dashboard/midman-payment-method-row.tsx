"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MidmanQrControls } from "./midman-qr-controls";

export const PAYMENT_TYPE_PRESETS = ["GCash", "MariBank", "GoTyme", "Maya", "BDO", "BPI"] as const;

import type { PaymentMethodRowData } from "@/types/payment";
export type { PaymentMethodRowData };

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
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <div className={`space-y-2.5 rounded-xl border p-3.5 ${row.isActive ? "bg-muted/20" : "border-destructive/30 bg-muted/10 opacity-75"}`}>
        <div className="flex items-center gap-2">
          <select
            aria-label="Payment type"
            value={row.methodName}
            onChange={(e) => onUpdate({ methodName: e.target.value })}
            className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {PAYMENT_TYPE_PRESETS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onUpdate({ isActive: !row.isActive })}
            className={`h-9 shrink-0 cursor-pointer rounded-md border px-3 text-xs font-medium transition ${
              row.isActive
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                : "border-destructive/40 bg-destructive/15 text-destructive hover:bg-destructive/25"
            }`}
          >
            {row.isActive ? "Available" : "Unavailable"}
          </button>
          <Button
            type="button" variant="ghost" size="icon"
            className="h-9 w-9 shrink-0 cursor-pointer text-muted-foreground hover:text-destructive"
            disabled={!canDelete}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            value={row.accountNumberMasked}
            onChange={(e) => onUpdate({ accountNumberMasked: e.target.value })}
            placeholder="Manual number (optional if QR)"
            className="h-9 text-xs"
          />
          <Input
            value={row.accountName}
            onChange={(e) => onUpdate({ accountName: e.target.value })}
            placeholder="Account Name (optional)"
            className="h-9 text-xs"
          />
        </div>

        <MidmanQrControls
          methodName={row.methodName}
          qrCodeUrl={row.qrCodeUrl}
          uploading={uploading}
          onUpload={onUploadQr}
          onRemove={() => onUpdate({ qrCodeUrl: null })}
        />
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Remove Payment Method?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this {row.methodName} payment method? Click Save Payment Details after to apply.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => { setConfirmDelete(false); onDelete(); }}
            >
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
