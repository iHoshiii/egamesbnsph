"use client";

import { useCallback, useRef, useState } from "react";
import { Camera, FileCheck2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReceiptCameraCapture } from "./receipt-camera-capture";

interface ReceiptFilePickerProps {
  file: File | null;
  onChange: (file: File | null) => void;
}

export function ReceiptFilePicker({ file, onChange }: ReceiptFilePickerProps) {
  const uploadRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const closeCamera = useCallback(() => setCameraOpen(false), []);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    onChange(e.target.files?.[0] ?? null);
    e.target.value = "";
  }

  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs font-medium text-foreground">
        Payment Receipt {!file && <span className="text-destructive">*</span>}
      </p>

      <input
        ref={uploadRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={handleSelect}
        className="hidden"
      />

      {!file ? (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5 text-xs" onClick={() => uploadRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />Upload
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5 text-xs" onClick={() => setCameraOpen(true)}>
            <Camera className="h-3.5 w-3.5" />Capture
          </Button>
        </div>
      ) : (
        <div className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs">
          <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-foreground">
            <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="min-w-0 flex-1 truncate" title={file.name}>{file.name}</span>
          </span>
          <button type="button" onClick={() => onChange(null)} aria-label="Remove receipt" className="shrink-0 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <ReceiptCameraCapture
        open={cameraOpen}
        onCapture={(captured) => { onChange(captured); setCameraOpen(false); }}
        onCancel={closeCamera}
      />
    </div>
  );
}
