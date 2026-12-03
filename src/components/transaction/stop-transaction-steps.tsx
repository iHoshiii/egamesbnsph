"use client";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ReceiptFilePicker } from "./receipt-file-picker";
import type { TransactionPartyOption } from "@/lib/utils/swap-flow";

export type StopOutcome = "SCAM" | "CANCELLED";

interface StopStepOneProps {
  outcome: StopOutcome;
  parties: TransactionPartyOption[];
  suspectedUserId: string;
  note: string;
  proofFile: File | null;
  requiresProof: boolean;
  onOutcomeChange: (next: StopOutcome) => void;
  onSuspectedChange: (next: string) => void;
  onNoteChange: (next: string) => void;
  onProofChange: (next: File | null) => void;
  onCancel: () => void;
  onNext: () => void;
}

export function StopStepOne({
  outcome,
  parties,
  suspectedUserId,
  note,
  proofFile,
  requiresProof,
  onOutcomeChange,
  onSuspectedChange,
  onNoteChange,
  onProofChange,
  onCancel,
  onNext,
}: StopStepOneProps) {
  const options = [
    { value: "SCAM" as const, title: "Mark as Scam", desc: "Fake receipt or scam attempt" },
    { value: "CANCELLED" as const, title: "Mark as Cancelled", desc: "Parties backed out or inactive" },
  ];
  const canContinue = note.trim().length >= 10 && (!requiresProof || Boolean(proofFile));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => {
          const active = outcome === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onOutcomeChange(opt.value)}
              className={`rounded-lg border p-3 text-left transition-colors ${
                active ? "border-destructive bg-destructive/10" : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <p className="text-xs font-semibold text-foreground">{opt.title}</p>
              <p className="text-[11px] text-muted-foreground">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {outcome === "SCAM" && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Report suspected user to Admin (Optional)</p>
          <div className="grid grid-cols-2 gap-2">
            {parties.map((p) => {
              const active = suspectedUserId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSuspectedChange(active ? "" : p.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left text-xs ${
                    active ? "border-destructive bg-destructive/10" : "border-border bg-card hover:border-foreground/30"
                  }`}
                >
                  <p className="truncate font-semibold text-foreground">{p.name}</p>
                  {p.role && <p className="text-[11px] text-muted-foreground">{p.role}</p>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="stop-tx-note" className="text-xs font-medium text-foreground">
          Reason (min 10 characters){note.trim().length < 10 && <span className="text-destructive"> *</span>}
        </label>
        <textarea
          id="stop-tx-note"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Explain why the deal is stopped (e.g. fake receipt, buyer backed out)..."
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-foreground">
          {requiresProof ? (
            <>Refund or Evidence Proof{!proofFile && <span className="text-destructive"> *</span>}</>
          ) : (
            "Proof Screenshot (Optional)"
          )}
        </p>
        <ReceiptFilePicker file={proofFile} onChange={onProofChange} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
        <Button type="button" variant="destructive" size="sm" disabled={!canContinue} onClick={onNext}>Continue</Button>
      </DialogFooter>
    </div>
  );
}

interface StopStepTwoProps {
  outcome: StopOutcome;
  suspectedName: string | null;
  busy: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export function StopStepTwo({ outcome, suspectedName, busy, onBack, onConfirm }: StopStepTwoProps) {
  const label = outcome === "SCAM" ? "Scam" : "Cancelled";
  return (
    <div className="space-y-4">
      <div className="space-y-1.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs">
        <p className="font-semibold text-destructive">Are you sure you want to mark this transaction as {label}?</p>
        <p className="text-foreground">
          This will stop the room for all parties, release the listing, keep the chat history for audit, and return both users to direct chat.
        </p>
        {outcome === "SCAM" && suspectedName && (
          <p className="font-medium text-foreground">A scam report against {suspectedName} will also be sent to Admin.</p>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onBack} disabled={busy}>Go Back</Button>
        <Button type="button" variant="destructive" size="sm" onClick={onConfirm} disabled={busy}>
          {busy ? "Stopping..." : `Yes, Mark as ${label}`}
        </Button>
      </DialogFooter>
    </div>
  );
}
