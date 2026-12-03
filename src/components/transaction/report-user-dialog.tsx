"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Flag } from "lucide-react";
import { createReportAction } from "@/app/actions/trust";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { TransactionPartyOption } from "@/lib/utils/swap-flow";

interface ReportUserDialogProps {
  transactionId: string;
  parties: TransactionPartyOption[];
}

export function ReportUserDialog({ transactionId, parties }: ReportUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const participants = parties;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setTargetId("");
      setReason("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetId || !reason.trim() || busy) return;
    setBusy(true);
    const res = await createReportAction({
      targetType: "USER",
      targetId,
      reason: reason.trim(),
      transactionId,
    });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    const targetName = participants.find((p) => p.id === targetId)?.name ?? "User";
    toast.success(`Reported ${targetName} for admin review.`);
    handleOpenChange(false);
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Report User"
        title="Report User"
        className="shrink-0 gap-1.5 border-destructive/30 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive sm:px-2.5"
      >
        <Flag className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Report User</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5 text-destructive">
              <Flag className="h-4 w-4" />
              Report a User
            </DialogTitle>
            <DialogDescription>
              Select the user involved in this transaction and describe what happened for admin review.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">
                Who are you reporting? {!targetId && <span className="text-destructive">*</span>}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {participants.map((p) => {
                  const selected = targetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTargetId(p.id)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        selected
                          ? "border-destructive bg-destructive/10 text-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      <p className="truncate text-xs font-semibold text-foreground">{p.name}</p>
                      {p.role && <p className="text-[11px] text-muted-foreground">{p.role}</p>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="report-user-reason" className="font-medium text-foreground">
                  Reason {!reason.trim() && <span className="text-destructive">*</span>}
                </label>
                <span className="text-[11px] text-muted-foreground">{reason.trim().length}/1000</span>
              </div>
              <textarea
                id="report-user-reason"
                rows={4}
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe scam attempt, fake receipt, abusive behavior, or rule violation..."
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={busy || !targetId || !reason.trim()}
              >
                {busy ? "Submitting..." : "Submit Report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
