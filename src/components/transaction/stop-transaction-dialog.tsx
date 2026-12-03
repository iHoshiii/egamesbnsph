"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { stopTransactionAction } from "@/app/actions/transaction-setup";
import { uploadChatPhoto } from "@/lib/utils/chat-image";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { StopStepOne, StopStepTwo, type StopOutcome } from "./stop-transaction-steps";
import type { TransactionPartyOption } from "@/lib/utils/swap-flow";

interface StopTransactionDialogProps {
  transactionId: string;
  currentUserId: string;
  requiresProof: boolean;
  parties: TransactionPartyOption[];
  onMutated: () => void;
}

export function StopTransactionDialog({
  transactionId,
  currentUserId,
  requiresProof,
  parties,
  onMutated,
}: StopTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [outcome, setOutcome] = useState<StopOutcome>("SCAM");
  const [suspectedUserId, setSuspectedUserId] = useState("");
  const [note, setNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const suspectedName = parties.find((p) => p.id === suspectedUserId)?.name ?? null;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setStep(1);
      setOutcome("SCAM");
      setSuspectedUserId("");
      setNote("");
      setProofFile(null);
    }
  }

  async function handleConfirm() {
    if (busy) return;
    if (note.trim().length < 10) {
      toast.error("Please enter a clear reason (at least 10 characters).");
      return;
    }
    if (requiresProof && !proofFile) {
      toast.error("Please attach refund or evidence proof before stopping.");
      return;
    }
    setBusy(true);
    try {
      const proofUrl = proofFile ? await uploadChatPhoto(currentUserId, proofFile) : undefined;
      const res = await stopTransactionAction({
        transactionId,
        outcome,
        suspectedUserId: outcome === "SCAM" && suspectedUserId ? suspectedUserId : undefined,
        note: note.trim(),
        proofUrl,
      });
      if ("error" in res && typeof res.error === "string") {
        toast.error(res.error);
        return;
      }
      toast.success(
        outcome === "SCAM"
          ? "Transaction marked as Scam and stopped for all parties."
          : "Transaction cancelled and stopped for all parties.",
      );
      handleOpenChange(false);
      onMutated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to stop transaction.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Mark Deal"
        title="Mark as Scam or Cancel Deal"
        className="shrink-0 gap-1.5 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive sm:px-2.5"
      >
        <ShieldAlert className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Mark as...</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">
              {step === 1 ? "Stop Transaction" : `Confirm Mark as ${outcome === "SCAM" ? "Scam" : "Cancelled"}`}
            </DialogTitle>
            <DialogDescription>
              {step === 1
                ? "Provide a clear reason before stopping this room."
                : "Please double-check before continuing. This action cannot be undone."}
            </DialogDescription>
          </DialogHeader>

          {step === 1 ? (
            <StopStepOne
              outcome={outcome}
              parties={parties}
              suspectedUserId={suspectedUserId}
              note={note}
              proofFile={proofFile}
              requiresProof={requiresProof}
              onOutcomeChange={setOutcome}
              onSuspectedChange={setSuspectedUserId}
              onNoteChange={setNote}
              onProofChange={setProofFile}
              onCancel={() => handleOpenChange(false)}
              onNext={() => setStep(2)}
            />
          ) : (
            <StopStepTwo
              outcome={outcome}
              suspectedName={suspectedName}
              busy={busy}
              onBack={() => setStep(1)}
              onConfirm={handleConfirm}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
