"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import { buildTagalogPledgeScript } from "@/lib/utils/surrender-flow";
import { MAX_SURRENDER_VIDEO_SECONDS } from "@/lib/validations/surrender";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SurrenderCameraModal, type CameraCaptureRequest } from "./surrender-camera-modal";
import type { SurrenderFormState } from "./surrender-form-state";
import { SurrenderMediaPicker } from "./surrender-media-picker";
import { validateSurrenderVideoFile } from "./surrender-upload-helpers";

type MediaFieldKey = "idFront" | "idBack" | "selfieWithId" | "pledgeVideo";

interface SurrenderInfoFieldsProps {
  form: SurrenderFormState;
  locating: boolean;
  onChange: <K extends keyof SurrenderFormState>(key: K, value: SurrenderFormState[K]) => void;
  onCaptureGps: () => void;
}

export function SurrenderInfoFields({
  form,
  locating,
  onChange,
  onCaptureGps,
}: SurrenderInfoFieldsProps) {
  const [cameraTarget, setCameraTarget] = useState<{ field: MediaFieldKey; request: CameraCaptureRequest } | null>(null);

  const todayLabel = new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
  const script = buildTagalogPledgeScript(form.fullName, todayLabel);

  async function handleVideoSelect(f: File | null) {
    if (!f) { onChange("pledgeVideo", null); return; }
    try {
      await validateSurrenderVideoFile(f);
      onChange("pledgeVideo", f);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid video file.");
    }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="space-y-1">
        <label className="font-medium text-foreground">Full Name {!form.fullName.trim() && <span className="text-destructive">*</span>}</label>
        <Input value={form.fullName} onChange={(e) => onChange("fullName", e.target.value)} placeholder="Juan Dela Cruz" required />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="font-medium text-foreground">Valid ID Front {!form.idFront && <span className="text-destructive">*</span>}</label>
          <SurrenderMediaPicker
            accept="image/jpeg,image/png,image/webp"
            mode="photo"
            file={form.idFront}
            onSelect={(f) => onChange("idFront", f)}
            onCaptureClick={() => setCameraTarget({ field: "idFront", request: { title: "Capture Valid ID (Front)", mode: "photo", facingMode: "environment" } })}
          />
        </div>
        <div className="space-y-1.5">
          <label className="font-medium text-foreground">Valid ID Back {!form.idBack && <span className="text-destructive">*</span>}</label>
          <SurrenderMediaPicker
            accept="image/jpeg,image/png,image/webp"
            mode="photo"
            file={form.idBack}
            onSelect={(f) => onChange("idBack", f)}
            onCaptureClick={() => setCameraTarget({ field: "idBack", request: { title: "Capture Valid ID (Back)", mode: "photo", facingMode: "environment" } })}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="font-medium text-foreground">
          Selfie Holding ID (Auto-timestamped on live capture) {!form.selfieWithId && <span className="text-destructive">*</span>}
        </label>
        <SurrenderMediaPicker
          accept="image/jpeg,image/png,image/webp"
          mode="photo"
          file={form.selfieWithId}
          onSelect={(f) => onChange("selfieWithId", f)}
          onCaptureClick={() => setCameraTarget({ field: "selfieWithId", request: { title: "Capture Selfie Holding ID", mode: "photo", facingMode: "user", stampTimestamp: true } })}
        />
      </div>

      <div className="space-y-1.5 rounded-lg border p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 flex-1 font-medium text-foreground">
            Current Location {!form.gps && <span className="text-destructive">*</span>}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={onCaptureGps} disabled={locating} className="h-7 shrink-0 gap-1 text-xs">
            <MapPin className="h-3.5 w-3.5" />
            {locating ? "Capturing GPS..." : form.gps ? "Recapture Location" : "Share Current Location"}
          </Button>
        </div>
        {form.gps && (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
            Captured: {form.gps.label ? `${form.gps.label} · ` : ""}
            {form.gps.lat.toFixed(5)}, {form.gps.lng.toFixed(5)}
            {form.gps.accuracyM !== null ? ` (Accuracy: ~${Math.round(form.gps.accuracyM)}m)` : ""}
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-lg border p-2.5">
          <p className="font-semibold text-foreground">Relative 1 {!form.relative1FbUrl.trim() && <span className="text-destructive">*</span>}</p>
          <Input value={form.relative1FbUrl} onChange={(e) => onChange("relative1FbUrl", e.target.value)} placeholder="https://facebook.com/relative1" required />
          <label className="block text-[11px] text-muted-foreground">Conversation Screenshot {!form.relative1Convo && <span className="text-destructive">*</span>}</label>
          <SurrenderMediaPicker accept="image/jpeg,image/png,image/webp" mode="photo" file={form.relative1Convo} onSelect={(f) => onChange("relative1Convo", f)} />
        </div>
        <div className="space-y-2 rounded-lg border p-2.5">
          <p className="font-semibold text-foreground">Relative 2 {!form.relative2FbUrl.trim() && <span className="text-destructive">*</span>}</p>
          <Input value={form.relative2FbUrl} onChange={(e) => onChange("relative2FbUrl", e.target.value)} placeholder="https://facebook.com/relative2" required />
          <label className="block text-[11px] text-muted-foreground">Conversation Screenshot {!form.relative2Convo && <span className="text-destructive">*</span>}</label>
          <SurrenderMediaPicker accept="image/jpeg,image/png,image/webp" mode="photo" file={form.relative2Convo} onSelect={(f) => onChange("relative2Convo", f)} />
        </div>
      </div>

      <div className="space-y-2 rounded-lg border p-3">
        <label className="block font-semibold text-foreground">
          Pledge Video (MP4/MOV/WebM, max {MAX_SURRENDER_VIDEO_SECONDS}s, 10 MB) {!form.pledgeVideo && <span className="text-destructive">*</span>}
        </label>
        <p className="rounded-md bg-muted/60 p-2.5 text-[11px] italic text-foreground">&ldquo;{script}&rdquo;</p>
        <SurrenderMediaPicker
          accept="video/mp4,video/quicktime,video/webm"
          mode="video"
          file={form.pledgeVideo}
          onSelect={(f) => { void handleVideoSelect(f); }}
          onCaptureClick={() => setCameraTarget({ field: "pledgeVideo", request: { title: "Record Tagalog Pledge Video (Max 25s)", mode: "video", facingMode: "user", scriptPrompt: script } })}
        />
      </div>

      <SurrenderCameraModal
        request={cameraTarget?.request ?? null}
        onClose={() => setCameraTarget(null)}
        onCaptured={(file) => {
          if (cameraTarget) onChange(cameraTarget.field, file);
        }}
      />
    </div>
  );
}
