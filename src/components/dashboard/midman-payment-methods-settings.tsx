"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, QrCode, Save, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { updateMidmanPaymentMethodsAction } from "@/app/actions/midman";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface MethodRow {
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
}

const ALLOWED_QR_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function MidmanPaymentMethodsSettings({
  userId,
  initialMethods,
}: {
  userId: string;
  initialMethods: MethodRow[];
}) {
  const [rows, setRows] = useState<MethodRow[]>(
    initialMethods.length > 0
      ? initialMethods
      : [{ methodName: "GCash", accountName: "", accountNumberMasked: "", qrCodeUrl: null }],
  );
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  function updateRow(idx: number, patch: Partial<MethodRow>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  async function handleQrUpload(idx: number, file: File | null) {
    if (!file) return;
    if (!ALLOWED_QR_TYPES.includes(file.type)) {
      toast.error("QR code must be JPG, PNG, or WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("QR code image must be 5 MB or smaller.");
      return;
    }
    setUploadingIdx(idx);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "png";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("midman-qr")
        .upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("midman-qr").getPublicUrl(path);
      updateRow(idx, { qrCodeUrl: data.publicUrl });
      toast.success("QR code uploaded. Click Save Payment Methods to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload QR code.");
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
    toast.success("Payment methods and QR codes saved.");
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <QrCode className="h-4 w-4 text-cta" />Midman Payment Methods &amp; QR Codes
        </CardTitle>
        <CardDescription>
          Add payment methods with QR codes and manual account numbers shown to payers during transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-3">
          {rows.map((row, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <div className="grid gap-2 sm:grid-cols-12">
                <Input
                  value={row.methodName} onChange={(e) => updateRow(idx, { methodName: e.target.value })}
                  placeholder="Method (e.g. GCash, Maya)" className="h-9 text-xs sm:col-span-3" required
                />
                <Input
                  value={row.accountName} onChange={(e) => updateRow(idx, { accountName: e.target.value })}
                  placeholder="Account Name" className="h-9 text-xs sm:col-span-4" required
                />
                <Input
                  value={row.accountNumberMasked} onChange={(e) => updateRow(idx, { accountNumberMasked: e.target.value })}
                  placeholder="Account Number" className="h-9 text-xs sm:col-span-4" required
                />
                <Button
                  type="button" variant="ghost" size="icon"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive sm:col-span-1"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {row.qrCodeUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.qrCodeUrl} alt={`${row.methodName} QR`} className="h-14 w-14 rounded-md border bg-white object-contain p-1" />
                )}
                <Input
                  type="file" accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingIdx === idx}
                  onChange={(e) => handleQrUpload(idx, e.target.files?.[0] ?? null)}
                  className="h-8 max-w-xs text-xs"
                />
                {row.qrCodeUrl && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => updateRow(idx, { qrCodeUrl: null })}>
                    Remove QR
                  </Button>
                )}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button" variant="outline" size="sm" disabled={rows.length >= 8} className="gap-1"
              onClick={() => setRows((prev) => [...prev, { methodName: "", accountName: "", accountNumberMasked: "", qrCodeUrl: null }])}
            >
              <Plus className="h-3.5 w-3.5" />Add Method
            </Button>
            <Button type="submit" size="sm" disabled={saving || uploadingIdx !== null} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Payment Methods"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
