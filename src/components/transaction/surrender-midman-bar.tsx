"use client";

import { useState } from "react";
import { toast } from "sonner";
import { reviewSurrenderAction } from "@/app/actions/surrender";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { SurrenderDetailsCard } from "./surrender-details-card";
import type { RoomSurrenderItem } from "@/types/surrender";

interface SurrenderMidmanBarProps {
  submissions: RoomSurrenderItem[];
  onReviewed: () => void;
}

export function SurrenderMidmanBar({ submissions, onReviewed }: SurrenderMidmanBarProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const pending = submissions.filter((s) => s.status === "SUBMITTED");
  const activeItem = submissions.find((s) => s.id === selectedId) ?? null;

  if (pending.length === 0) return null;

  async function handleReview(surrenderId: string, decision: "APPROVED" | "REJECTED") {
    if (busy) return;
    setBusy(true);
    const res = await reviewSurrenderAction({ surrenderId, decision, notes: notes.trim() });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    toast.success(decision === "APPROVED" ? "Verification info approved." : "Resubmission requested.");
    setNotes("");
    setSelectedId(null);
    onReviewed();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2.5 text-xs sm:px-4">
        <p className="min-w-0 flex-1 font-semibold text-foreground">
          Private verification info from {pending.map((item) => `@${item.userName}`).join(" and ")} ready for review
        </p>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          {pending.map((item) => (
            <Button key={item.id} type="button" size="sm" onClick={() => setSelectedId(item.id)} className="h-8 px-3 text-xs">
              Review {item.userName}
            </Button>
          ))}
        </div>
      </div>

      <Dialog open={Boolean(activeItem)} onOpenChange={(next) => { if (!next) { setSelectedId(null); setNotes(""); } }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Review Verification Info (Midman Only)</DialogTitle>
            <DialogDescription>
              Check ID photos, selfie timestamp, live GPS location, both relatives, and the Tagalog pledge video before approving.
            </DialogDescription>
          </DialogHeader>

          {activeItem && (
            <div className="space-y-4">
              <SurrenderDetailsCard item={activeItem} />
              <div className="space-y-2 border-t pt-3">
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional note (or reason if requesting resubmission)..."
                  className="h-8 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => handleReview(activeItem.id, "REJECTED")}>
                    Request Resubmit
                  </Button>
                  <Button type="button" size="sm" disabled={busy} onClick={() => handleReview(activeItem.id, "APPROVED")}>
                    {busy ? "Saving..." : "Approve Info"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
