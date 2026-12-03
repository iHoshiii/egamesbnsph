"use client";

import { useState } from "react";
import { toast } from "sonner";
import { submitSurrenderAction } from "@/app/actions/surrender";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { SurrenderResubmitDraft } from "@/types/surrender";
import {
  buildInitialSurrenderForm,
  resolveMediaSlotPath,
  type SurrenderFormState,
} from "./surrender-form-state";
import { SurrenderInfoFields } from "./surrender-info-fields";
import { captureDeviceGps } from "./surrender-upload-helpers";

interface SurrenderInfoDialogProps {
  transactionId: string;
  currentUserId: string;
  midmanName: string;
  resubmitDraft?: SurrenderResubmitDraft;
  reviewNotes?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted: () => void;
}

export function SurrenderInfoDialog({
  transactionId,
  currentUserId,
  midmanName,
  resubmitDraft,
  reviewNotes,
  open,
  onOpenChange,
  onSubmitted,
}: SurrenderInfoDialogProps) {
  const [form, setForm] = useState<SurrenderFormState>(() => buildInitialSurrenderForm(resubmitDraft));
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);

  function updateField<K extends keyof SurrenderFormState>(key: K, value: SurrenderFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCaptureGps() {
    setLocating(true);
    try {
      const gps = await captureDeviceGps();
      updateField("gps", gps);
      toast.success("GPS location captured.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to capture GPS.");
    } finally {
      setLocating(false);
    }
  }

  const ready = Boolean(
    form.fullName.trim().length >= 2 &&
      form.idFront &&
      form.idBack &&
      form.selfieWithId &&
      form.gps &&
      form.relative1FbUrl.trim() &&
      form.relative1Convo &&
      form.relative2FbUrl.trim() &&
      form.relative2Convo &&
      form.pledgeVideo,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || !form.gps || busy) return;
    setBusy(true);
    try {
      const [idFrontPath, idBackPath, selfieWithIdPath, relative1ConvoPath, relative2ConvoPath, pledgeVideoPath] =
        await Promise.all([
          resolveMediaSlotPath(currentUserId, form.idFront, "image", "id-front"),
          resolveMediaSlotPath(currentUserId, form.idBack, "image", "id-back"),
          resolveMediaSlotPath(currentUserId, form.selfieWithId, "image", "selfie-id"),
          resolveMediaSlotPath(currentUserId, form.relative1Convo, "image", "rel1-convo"),
          resolveMediaSlotPath(currentUserId, form.relative2Convo, "image", "rel2-convo"),
          resolveMediaSlotPath(currentUserId, form.pledgeVideo, "video", "pledge-video"),
        ]);

      const res = await submitSurrenderAction({
        transactionId,
        fullName: form.fullName.trim(),
        idFrontPath,
        idBackPath,
        selfieWithIdPath,
        locationLat: form.gps.lat,
        locationLng: form.gps.lng,
        locationAccuracyM: form.gps.accuracyM,
        locationTimezone: form.gps.timezone,
        relative1FbUrl: form.relative1FbUrl.trim(),
        relative1ConvoPath,
        relative2FbUrl: form.relative2FbUrl.trim(),
        relative2ConvoPath,
        pledgeVideoPath,
      });
      if ("error" in res && typeof res.error === "string") throw new Error(res.error);

      toast.success(`Verification info sent privately to ${midmanName}.`);
      onOpenChange(false);
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit info.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Surrender Verification Info</DialogTitle>
          <DialogDescription>
            Sent privately to {midmanName} only (never visible to the other trader). Admins can only view it if a scam report or dispute is opened.
          </DialogDescription>
        </DialogHeader>

        {reviewNotes && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            Midman note: {reviewNotes}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <SurrenderInfoFields
            form={form}
            locating={locating}
            onChange={updateField}
            onCaptureGps={handleCaptureGps}
          />
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy || !ready}>
              {busy ? "Uploading & Submitting..." : "Submit Privately to Midman"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
