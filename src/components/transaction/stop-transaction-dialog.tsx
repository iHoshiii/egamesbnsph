"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { stopTransactionAction } from "@/app/actions/transaction-setup";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { StopStepOne, StopStepTwo, type StopOutcome } from "./stop-transaction-steps";
import type { TransactionPartyOption } from "@/lib/utils/swap-flow";

interface StopTransactionDialogProps {
  transactionId: string;
  parties: TransactionPartyOption[];
  onMutated: () => void;
}

export function StopTransactionDialog({
  transactionId,
  parties,
  onMutated,
}: StopTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [outcome, setOutcome] = useState<StopOutcome>("SCAM");
  const [suspectedUserId, setSuspectedUserId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const suspectedName = parties.find((p) => p.id === suspectedUserId)?.name ?? null;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setStep(1);
      setOutcome("SCAM");
      setSuspectedUserId("");
      setNote("");
    }
  }

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    const res = await stopTransactionAction({
      transactionId,
      outcome,
      suspectedUserId: outcome === "SCAM" && suspectedUserId ? suspectedUserId : undefined,
      note: note.trim(),
    });
    setBusy(false);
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
            <DialogTitle className="flex items-center gap-1.5 text-destructive">
              {step === 1 ? <ShieldAlert className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {step === 1 ? "Stop Transaction" : `Confirm Mark as ${outcome === "SCAM" ? "Scam" : "Cancelled"}`}
            </DialogTitle>
            <DialogDescription>
              {step === 1
                ? "Choose how to end this transaction. A second confirmation is required before stopping the room."
                : "Please double-check before continuing. This action cannot be undone."}
            </DialogDescription>
          </DialogHeader>

          {step === 1 ? (
            <StopStepOne
              outcome={outcome}
              parties={parties}
              suspectedUserId={suspectedUserId}
              note={note}
              onOutcomeChange={setOutcome}
              onSuspectedChange={setSuspectedUserId}
              onNoteChange={setNote}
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
