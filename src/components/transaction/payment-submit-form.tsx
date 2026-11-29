"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { submitPaymentAction } from "@/app/actions/transaction";
import { ALLOWED_RECEIPT_TYPES, MAX_RECEIPT_BYTES } from "@/lib/validations/transaction";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentMethodViewer, type PaymentMethodItem } from "./payment-method-viewer";

export type { PaymentMethodItem };

interface PaymentSubmitFormProps {
  transactionId: string;
  currentUserId: string;
  purpose: "ESCROW" | "SELLER_FEE";
  expectedAmountCentavos: number;
  noticeText: string;
  submitLabel: string;
  paymentMethods: PaymentMethodItem[];
  onSubmitted: () => void;
}

export function PaymentSubmitForm({
  transactionId,
  currentUserId,
  purpose,
  expectedAmountCentavos,
  noticeText,
  submitLabel,
  paymentMethods,
  onSubmitted,
}: PaymentSubmitFormProps) {
  const [selectedMethodId, setSelectedMethodId] = useState("");
  const [amount, setAmount] = useState(
    expectedAmountCentavos > 0 ? String(expectedAmountCentavos / 100) : "",
  );
  const [refNo, setRefNo] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedMethod = paymentMethods.find((m) => m.id === selectedMethodId) ?? null;
  const methodReady = paymentMethods.length === 0 || Boolean(selectedMethod);
  const paymentMethodLabel = selectedMethod
    ? `${selectedMethod.methodName} (${selectedMethod.accountName})`
    : "Manual Transfer";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!methodReady) { toast.error("Please choose a payment method first."); return; }
    if (!file) { toast.error("Please attach your payment receipt."); return; }
    if (!ALLOWED_RECEIPT_TYPES.includes(file.type as (typeof ALLOWED_RECEIPT_TYPES)[number])) {
      toast.error("Only JPG, PNG, WebP, or PDF receipts are allowed."); return;
    }
    if (file.size > MAX_RECEIPT_BYTES) { toast.error("Receipt must be 5 MB or smaller."); return; }

    setBusy(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${currentUserId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("private-payments")
        .upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);

      const res = await submitPaymentAction({
        transactionId,
        purpose,
        paymentMethodLabel,
        amountPesos: Number(amount),
        referenceNumber: refNo,
        storagePath: path,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });
      if (res.error) throw new Error(res.error);
      toast.success("Receipt sent for midman verification.");
      setFile(null);
      setRefNo("");
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t pt-3">
      <div className="rounded-lg border border-cta/50 bg-cta/10 p-2.5 text-xs font-medium text-foreground">
        {noticeText}
      </div>

      {paymentMethods.length > 0 && (
        <PaymentMethodViewer
          methods={paymentMethods}
          selectedId={selectedMethodId}
          onSelect={setSelectedMethodId}
        />
      )}

      {methodReady && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Amount ({formatPhpFromCentavos(expectedAmountCentavos)})</Label>
              <Input type="number" step="0.01" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Reference No.</Label>
              <Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="e.g. GCash Ref" required />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Upload Receipt for Midman Check (max 5 MB)</Label>
            <Input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
          </div>

          <Button type="submit" className="w-full gap-1.5" disabled={busy}>
            <Upload className="h-4 w-4" />
            {submitLabel}
          </Button>
        </>
      )}
    </form>
  );
}
