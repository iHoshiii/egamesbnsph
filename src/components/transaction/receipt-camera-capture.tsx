"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface ReceiptCameraCaptureProps {
  open: boolean;
  onCapture: (file: File) => void;
  onCancel: () => void;
}

export function ReceiptCameraCapture({ open, onCapture, onCancel }: ReceiptCameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error("Camera is not supported in this browser.");
        onCancel();
        return;
      }
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : "";
        toast.error(
          name === "NotFoundError"
            ? "No camera detected on this device."
            : "Camera permission denied. Allow camera access in your browser.",
        );
        onCancel();
      }
    }

    void startCamera();
    return () => {
      cancelled = true;
      setReady(false);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open, onCancel]);

  function handleSnap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) { toast.error("Failed to capture photo."); return; }
        streamRef.current?.getTracks().forEach((t) => t.stop());
        onCapture(new File([blob], `receipt-${Date.now()}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9,
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Camera className="h-4 w-4 text-cta" />Capture Payment Receipt
          </DialogTitle>
          <DialogDescription>Position your receipt clearly in frame and click Take Photo.</DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border border-border bg-black">
          <video ref={videoRef} playsInline muted className="aspect-video max-h-[60vh] w-full object-contain" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button type="button" variant="outline" onClick={onCancel} className="gap-1.5">
            <X className="h-4 w-4" />Cancel
          </Button>
          <Button type="button" disabled={!ready} onClick={handleSnap} className="gap-1.5">
            <Camera className="h-4 w-4" />Take Photo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
