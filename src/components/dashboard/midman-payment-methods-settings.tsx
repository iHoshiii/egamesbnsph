"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, QrCode, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { updateMidmanPaymentMethodsAction } from "@/app/actions/midman";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MidmanPaymentMethodRow,
  PAYMENT_TYPE_PRESETS,
  type PaymentMethodRowData,
} from "./midman-payment-method-row";

const ALLOWED_QR_TYPES = ["image/jpeg", "image/png", "image/webp"];

function normalizePreset(name: string): string {
  const match = PAYMENT_TYPE_PRESETS.find((p) => p.toLowerCase() === name.trim().toLowerCase());
  return match ?? PAYMENT_TYPE_PRESETS[0];
}

export function MidmanPaymentMethodsSettings({
  userId,
  initialMethods,
}: {
  userId: string;
  initialMethods: PaymentMethodRowData[];
}) {
  const [rows, setRows] = useState<PaymentMethodRowData[]>(
    initialMethods.length > 0
      ? initialMethods.map((m) => ({ ...m, methodName: normalizePreset(m.methodName), isActive: m.isActive ?? true }))
      : [{ methodName: "GCash", accountName: "", accountNumberMasked: "", qrCodeUrl: null, isActive: true }],
  );
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  function updateRow(idx: number, patch: Partial<PaymentMethodRowData>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  async function handleQrUpload(idx: number, file: File | null) {
    if (!file) return;
    if (!ALLOWED_QR_TYPES.includes(file.type)) { toast.error("QR photo must be JPG, PNG, or WebP."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("QR photo must be 5 MB or smaller."); return; }
    setUploadingIdx(idx);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "png";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("midman-qr").upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("midman-qr").getPublicUrl(path);
      updateRow(idx, { qrCodeUrl: data.publicUrl });
      toast.success("Photo uploaded. Click Save Payment Details to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload photo.");
    } finally {
      setUploadingIdx(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateMidmanPaymentMethodsAction({ methods: rows });
    setSaving(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Payment details saved.");
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <QrCode className="h-4 w-4 text-cta" />Payment Details
        </CardTitle>
        <CardDescription>
          Add payment types with a QR photo, manual number, or both. Mark any method Unavailable to disable it for buyers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((row, idx) => (
              <MidmanPaymentMethodRow
                key={idx}
                row={row}
                uploading={uploadingIdx === idx}
                canDelete={rows.length > 1}
                onUpdate={(patch) => updateRow(idx, patch)}
                onUploadQr={(file) => handleQrUpload(idx, file)}
                onDelete={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button" variant="outline" size="sm" disabled={rows.length >= 12} className="gap-1"
              onClick={() => setRows((prev) => [...prev, { methodName: "GCash", accountName: "", accountNumberMasked: "", qrCodeUrl: null, isActive: true }])}
            >
              <Plus className="h-3.5 w-3.5" />Add Payment Detail
            </Button>
            <Button type="submit" size="sm" disabled={saving || uploadingIdx !== null} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Payment Details"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
