"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Flag, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createReportAction } from "@/app/actions/trust";
import { ALLOWED_EVIDENCE_TYPES, MAX_EVIDENCE_BYTES } from "@/lib/validations/trust";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface ReportMidmanDialogProps {
  currentUserId: string;
  midmanUserId: string;
  midmanName: string;
  transactionId?: string;
  compact?: boolean;
}

export function ReportMidmanDialog({
  currentUserId,
  midmanUserId,
  midmanName,
  transactionId,
  compact = false,
}: ReportMidmanDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setReason("");
      setFile(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !reason.trim() || busy) return;
    if (!ALLOWED_EVIDENCE_TYPES.includes(file.type as (typeof ALLOWED_EVIDENCE_TYPES)[number])) {
      toast.error("Only JPG, PNG, WebP, or PDF proof files are allowed.");
      return;
    }
    if (file.size > MAX_EVIDENCE_BYTES) {
      toast.error("Max proof file size is 5 MB.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const storagePath = `${currentUserId}/report-proof-${crypto.randomUUID()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("private-disputes")
        .upload(storagePath, file, { contentType: file.type });
      if (uploadErr) throw new Error(uploadErr.message);

      const res = await createReportAction({
        targetType: "USER",
        targetId: midmanUserId,
        reason: reason.trim(),
        transactionId,
        proof: { storagePath, mimeType: file.type, fileSizeBytes: file.size },
      });
      if (res.error) throw new Error(res.error);

      toast.success(`Reported ${midmanName} for admin review.`);
      handleOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit report.");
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
        aria-label="Report Midman"
        title="Report Midman"
        className="shrink-0 gap-1.5 border-destructive/30 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive sm:px-2.5"
      >
        <Flag className="h-3.5 w-3.5" />
        <span className={compact ? "hidden sm:inline" : ""}>Report Midman</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5 text-destructive">
              <Flag className="h-4 w-4" />
              Report Midman
            </DialogTitle>
            <DialogDescription>
              Report {midmanName} for admin review. Upload proof (screenshot, receipt, or PDF) to submit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="report-midman-proof" className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Upload className="h-3.5 w-3.5" />
                <span>Proof {!file && <span className="text-destructive">*</span>} (JPG/PNG/WebP/PDF, max 5 MB)</span>
              </label>
              <Input
                id="report-midman-proof"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="report-midman-reason" className="font-medium text-foreground">
                  Reason {!reason.trim() && <span className="text-destructive">*</span>}
                </label>
                <span className="text-[11px] text-muted-foreground">{reason.trim().length}/1000</span>
              </div>
              <textarea
                id="report-midman-reason"
                rows={3}
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain what happened with this midman..."
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" size="sm" disabled={busy || !file || !reason.trim()}>
                {busy ? "Uploading & Submitting..." : "Submit Report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
