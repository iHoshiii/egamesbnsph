"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeclineAssignmentDialogProps {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
}

export function DeclineAssignmentDialog({
  open,
  busy,
  onOpenChange,
  onConfirm,
}: DeclineAssignmentDialogProps) {
  const [reason, setReason] = useState("");

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    if (!next) setReason("");
  }

  function handleSubmit() {
    onConfirm(reason.trim());
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Decline Transaction Request</DialogTitle>
          <DialogDescription>
            Both buyer and seller will return to their direct chat so they can pick another midman.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          <label htmlFor="decline-assignment-reason" className="text-xs font-medium text-foreground">
            Reason (Optional)
          </label>
          <textarea
            id="decline-assignment-reason"
            rows={2}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Currently busy, please choose another available midman."
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={handleSubmit} disabled={busy}>
            {busy ? "Declining..." : "Decline Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
