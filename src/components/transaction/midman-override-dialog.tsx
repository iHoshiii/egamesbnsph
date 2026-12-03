"use client";

import { useState } from "react";
import { toast } from "sonner";
import { midmanForceReleaseAction } from "@/app/actions/transaction-setup";
import { uploadChatPhoto } from "@/lib/utils/chat-image";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReceiptFilePicker } from "./receipt-file-picker";

interface MidmanOverrideDialogProps {
  transactionId: string;
  currentUserId: string;
  onMutated: () => void;
}

export function MidmanOverrideDialog({
  transactionId,
  currentUserId,
  onMutated,
}: MidmanOverrideDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = reason.trim().length >= 10 && Boolean(proofFile) && !busy;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setReason("");
      setProofFile(null);
    }
  }

  async function handleConfirm() {
    if (!canSubmit || !proofFile) return;
    setBusy(true);
    try {
      const proofUrl = await uploadChatPhoto(currentUserId, proofFile);
      const res = await midmanForceReleaseAction({
        transactionId,
        reason: reason.trim(),
        proofUrl,
      });
      if ("error" in res && typeof res.error === "string") {
        toast.error(res.error);
        return;
      }
      toast.success("24-hour override completed and logged.");
      handleOpenChange(false);
      onMutated();
    } catch (err) {
      toast.error(toUserErrorMessage(err, "Could not complete override. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" size="sm" variant="destructive" onClick={() => setOpen(true)} className="h-7 shrink-0 px-2.5 text-[11px]">
        Force Release (24h)
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Midman 24-Hour Override</DialogTitle>
            <DialogDescription>
              Use only after verifying the account was genuinely handed over and the other party stayed unresponsive for 24 hours. Proof and reason are permanently logged for Admin review.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="override-reason" className="text-xs font-medium text-foreground">
                Reason (min 10 characters){reason.trim().length < 10 && <span className="text-destructive"> *</span>}
              </label>
              <textarea
                id="override-reason"
                rows={2}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain what proof you verified (e.g. rebind screenshot confirmed, party silent for 24h)..."
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-foreground">
                Proof of Handoff{!proofFile && <span className="text-destructive"> *</span>}
              </p>
              <ReceiptFilePicker file={proofFile} onChange={setProofFile} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={handleConfirm} disabled={!canSubmit}>
              {busy ? "Submitting..." : "Confirm Force Release"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
