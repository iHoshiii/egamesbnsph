"use client";

import { useCallback, useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { ALLOWED_CHAT_IMAGE_TYPES, MAX_CHAT_IMAGE_BYTES } from "@/lib/utils/chat-image";
import { Button } from "@/components/ui/button";
import { ReceiptCameraCapture } from "@/components/transaction/receipt-camera-capture";

interface ChatPhotoButtonsProps {
  disabled?: boolean;
  onSelectPhoto: (file: File) => void;
}

export function ChatPhotoButtons({ disabled = false, onSelectPhoto }: ChatPhotoButtonsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const closeCamera = useCallback(() => setCameraOpen(false), []);

  function validateAndPick(file: File | null) {
    if (!file) return;
    if (!ALLOWED_CHAT_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_CHAT_IMAGE_TYPES)[number])) {
      toast.error("Only JPG, PNG, or WebP photos are allowed.");
      return;
    }
    if (file.size > MAX_CHAT_IMAGE_BYTES) {
      toast.error("Photo must be 5 MB or smaller.");
      return;
    }
    onSelectPhoto(file);
  }

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => { validateAndPick(e.target.files?.[0] ?? null); e.target.value = ""; }}
        className="hidden"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        title="Add photo"
        aria-label="Add photo"
        onClick={() => fileRef.current?.click()}
        className="shrink-0 text-muted-foreground hover:text-foreground"
      >
        <ImagePlus className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        title="Capture photo"
        aria-label="Capture photo"
        onClick={() => setCameraOpen(true)}
        className="shrink-0 text-muted-foreground hover:text-foreground"
      >
        <Camera className="h-4 w-4" />
      </Button>
      <ReceiptCameraCapture
        open={cameraOpen}
        onCapture={(file) => { validateAndPick(file); setCameraOpen(false); }}
        onCancel={closeCamera}
      />
    </>
  );
}
