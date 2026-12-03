"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { submitPaymentAction } from "@/app/actions/transaction";
import { ALLOWED_RECEIPT_TYPES, MAX_RECEIPT_BYTES } from "@/lib/validations/transaction";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ReceiptFilePicker } from "./receipt-file-picker";

interface BuyerReceiptFormProps {
  transactionId: string;
  currentUserId: string;
  paymentMethodLabel: string;
  expectedAmountCentavos: number;
  purpose?: "ESCROW" | "SELLER_FEE";
  onSuccess: () => void;
}

export function BuyerReceiptForm({
  transactionId,
  currentUserId,
  paymentMethodLabel,
  expectedAmountCentavos,
  purpose = "ESCROW",
  onSuccess,
}: BuyerReceiptFormProps) {
  const [refNo, setRefNo] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { toast.error("Please upload or capture your payment receipt."); return; }
    if (!ALLOWED_RECEIPT_TYPES.includes(file.type as (typeof ALLOWED_RECEIPT_TYPES)[number])) {
      toast.error("Only JPG, PNG, WebP, or PDF receipts are allowed."); return;
    }
    if (file.size > MAX_RECEIPT_BYTES) { toast.error("Receipt must be 5 MB or smaller."); return; }

    setBusy(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${currentUserId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("private-payments").upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);

      const res = await submitPaymentAction({
        transactionId,
        purpose,
        paymentMethodLabel,
        amountPesos: expectedAmountCentavos / 100,
        referenceNumber: refNo,
        storagePath: path,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });
      if (res.error) throw new Error(res.error);
      toast.success("Receipt sent for midman verification.");
      setRefNo("");
      setFile(null);
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-3">
      <Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="Reference No. (optional)" className="h-9 text-xs" />
      <ReceiptFilePicker file={file} onChange={setFile} />
      <Button type="submit" className="w-full gap-1.5" disabled={busy || !file}>
        <Upload className="h-4 w-4" />
        {busy ? "Uploading..." : `Send Receipt (${formatPhpFromCentavos(expectedAmountCentavos)})`}
      </Button>
    </form>
  );
}
