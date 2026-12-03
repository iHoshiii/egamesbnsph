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
      <div className="flex items-center justify-between gap-2 border-t border-border bg-card/95 px-2.5 py-2 text-xs sm:px-4 sm:py-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-[10px] font-semibold text-foreground sm:text-xs">
            {wasRejected
              ? "Midman requested you to resubmit verification info"
              : "Surrender verification info privately to Midman"}
          </p>
          {wasRejected && existingSubmission?.reviewNotes && (
            <p className="truncate text-[10px] text-destructive sm:text-[11px]">Note: {existingSubmission.reviewNotes}</p>
          )}
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)} className="h-7 shrink-0 px-2.5 text-[11px] sm:h-8 sm:px-4 sm:text-xs">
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
