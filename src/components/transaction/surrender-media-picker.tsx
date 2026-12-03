"use client";

import { useRef } from "react";
import { Camera, Upload, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SurrenderMediaSlot } from "./surrender-form-state";

interface SurrenderMediaPickerProps {
  accept: string;
  mode: "photo" | "video";
  file: SurrenderMediaSlot;
  onSelect: (file: File | null) => void;
  onCaptureClick?: () => void;
}

export function SurrenderMediaPicker({
  accept,
  mode,
  file,
  onSelect,
  onCaptureClick,
}: SurrenderMediaPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Enforce 1 file per slot by hiding upload/capture controls once a file is set
  if (file) {
    const label = typeof file === "string" ? "Saved file" : file.name;
    return (
      <div className="flex h-8 items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2.5 text-[11px]">
        <span className="truncate font-medium text-foreground">{label}</span>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="shrink-0 text-muted-foreground hover:text-destructive"
          aria-label="Remove file"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          onSelect(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <div className={onCaptureClick ? "grid grid-cols-2 gap-1.5" : "grid grid-cols-1"}>
        <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()} className="h-8 gap-1.5 text-xs">
          <Upload className="h-3.5 w-3.5" />
          Choose File
        </Button>
        {onCaptureClick && (
          <Button type="button" size="sm" variant="secondary" onClick={onCaptureClick} className="h-8 gap-1.5 text-xs">
            {mode === "photo" ? <Camera className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {mode === "photo" ? "Capture Photo" : "Record Video"}
          </Button>
        )}
      </div>
    </div>
  );
}
