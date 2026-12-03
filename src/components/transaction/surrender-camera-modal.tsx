"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Square, SwitchCamera, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MAX_SURRENDER_VIDEO_SECONDS } from "@/lib/validations/surrender";
import { captureVideoFrameAsJpeg } from "./surrender-upload-helpers";

export interface CameraCaptureRequest {
  title: string;
  mode: "photo" | "video";
  facingMode: "user" | "environment";
  stampTimestamp?: boolean;
  scriptPrompt?: string;
}

interface SurrenderCameraModalProps {
  request: CameraCaptureRequest | null;
  onClose: () => void;
  onCaptured: (file: File) => void;
}

export function SurrenderCameraModal({ request, onClose, onCaptured }: SurrenderCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [facingOverride, setFacingOverride] = useState<{ req: CameraCaptureRequest; mode: "user" | "environment" } | null>(null);
  const activeFacing = facingOverride?.req === request ? facingOverride.mode : (request?.facingMode ?? "environment");

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
  }

  useEffect(() => {
    if (!request) return;
    let active = true;
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not supported in this browser.");
        }
        const videoConstraints: MediaTrackConstraints =
          request.mode === "video"
            ? { facingMode: { ideal: activeFacing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 24 } }
            : { facingMode: { ideal: activeFacing } };
        const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: request.mode === "video" });
        if (!active) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
        setReady(true);
      } catch (err) {
        if (facingOverride?.req === request) {
          toast.error("Could not switch camera on this device.");
          setFacingOverride(null);
          return;
        }
        toast.error(err instanceof Error ? err.message : "Could not open camera.");
        onClose();
      }
    })();

    return () => { active = false; setReady(false); setRecording(false); setSeconds(0); stopTracks(); };
  }, [request, activeFacing, facingOverride, onClose]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setSeconds((s) => {
        const next = s + 1;
        if (next >= MAX_SURRENDER_VIDEO_SECONDS && recorderRef.current?.state === "recording") {
          recorderRef.current.stop();
          setRecording(false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  async function handleSnapPhoto() {
    if (!videoRef.current || !request) return;
    try {
      const file = await captureVideoFrameAsJpeg(videoRef.current, Boolean(request.stampTimestamp));
      stopTracks(); onCaptured(file); onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to capture photo.");
    }
  }

  function handleToggleRecord() {
    if (!streamRef.current) return;
    if (recording && recorderRef.current) { recorderRef.current.stop(); setRecording(false); return; }
    const mimeType = MediaRecorder.isTypeSupported("video/webm") ? "video/webm" : "video/mp4";
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current, { mimeType, videoBitsPerSecond: 350_000, audioBitsPerSecond: 64_000 });
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const file = new File([blob], `pledge-${Date.now()}.${mimeType.includes("mp4") ? "mp4" : "webm"}`, { type: mimeType });
      stopTracks(); onCaptured(file); onClose();
    };
    recorderRef.current = rec; setSeconds(0); setRecording(true); rec.start();
  }

  return (
    <Dialog open={Boolean(request)} onOpenChange={(open) => { if (!open) { stopTracks(); onClose(); } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{request?.title ?? "Camera"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-xs">
          {request?.scriptPrompt && (
            <p className="rounded-lg border border-border bg-muted/60 p-2.5 text-[11px] italic text-foreground">
              Read aloud: &ldquo;{request.scriptPrompt}&rdquo;
            </p>
          )}
          <div className="relative aspect-video overflow-hidden rounded-xl border bg-black">
            <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
            {!recording && (
              <button
                type="button"
                disabled={!request}
                onClick={() => request && setFacingOverride({ req: request, mode: activeFacing === "user" ? "environment" : "user" })}
                className="absolute left-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/80"
              >
                <SwitchCamera className="h-3.5 w-3.5" />
                {activeFacing === "user" ? "Back Cam" : "Front Cam"}
              </button>
            )}
            {recording && (
              <span className="absolute right-2.5 top-2.5 rounded-full bg-destructive px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                REC 00:{String(Math.min(seconds, MAX_SURRENDER_VIDEO_SECONDS)).padStart(2, "0")} / 00:{MAX_SURRENDER_VIDEO_SECONDS}
              </span>
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => { stopTracks(); onClose(); }}>Cancel</Button>
            {request?.mode === "photo" ? (
              <Button type="button" size="sm" disabled={!ready} onClick={handleSnapPhoto} className="gap-1.5">
                <Camera className="h-3.5 w-3.5" />Capture Photo
              </Button>
            ) : (
              <Button type="button" size="sm" variant={recording ? "destructive" : "default"} disabled={!ready} onClick={handleToggleRecord} className="gap-1.5">
                {recording ? <><Square className="h-3.5 w-3.5" />Stop &amp; Use Video</> : <><Video className="h-3.5 w-3.5" />Start Recording</>}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
