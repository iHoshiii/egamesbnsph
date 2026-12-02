"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SurrenderInfoDialog } from "./surrender-info-dialog";
import type { RoomSurrenderItem } from "@/types/surrender";

interface SurrenderSubmitBarProps {
  transactionId: string;
  currentUserId: string;
  midmanName: string;
  existingSubmission?: RoomSurrenderItem;
  onSubmitted: () => void;
}

export function SurrenderSubmitBar({
  transactionId,
  currentUserId,
  midmanName,
  existingSubmission,
  onSubmitted,
}: SurrenderSubmitBarProps) {
  const [open, setOpen] = useState(false);
  const wasRejected = existingSubmission?.status === "REJECTED";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-3 text-xs">
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-foreground">
            {wasRejected
              ? "Midman requested you to resubmit verification info"
              : "Surrender verification info privately to Midman"}
          </p>
          {wasRejected && existingSubmission?.reviewNotes && (
            <p className="text-[11px] text-destructive">Note: {existingSubmission.reviewNotes}</p>
          )}
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)} className="h-8 shrink-0 px-4 text-xs">
          {wasRejected ? "Resubmit Info" : "Surrender Info"}
        </Button>
      </div>

      <SurrenderInfoDialog
        key={existingSubmission?.submittedAt ?? "new"}
        transactionId={transactionId}
        currentUserId={currentUserId}
        midmanName={midmanName}
        resubmitDraft={wasRejected ? existingSubmission?.resubmitDraft : undefined}
        reviewNotes={wasRejected ? existingSubmission?.reviewNotes : null}
        open={open}
        onOpenChange={setOpen}
        onSubmitted={onSubmitted}
      />
    </>
  );
}
