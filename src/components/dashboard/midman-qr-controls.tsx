"use client";

import { useRef, useState } from "react";
import { Eye, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface MidmanQrControlsProps {
  methodName: string;
  qrCodeUrl: string | null;
  uploading: boolean;
  onUpload: (file: File | null) => void;
  onRemove: () => void;
}

export function MidmanQrControls({
  methodName,
  qrCodeUrl,
  uploading,
  onUpload,
  onRemove,
}: MidmanQrControlsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const qrThumb = qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={qrCodeUrl} alt={`${methodName} QR`} className="h-11 w-11 rounded-md border bg-white object-contain p-1" />
  ) : null;
  const qrFull = qrCodeUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={qrCodeUrl} alt={`${methodName} QR`} className="mx-auto aspect-square w-full max-w-80 rounded-xl bg-white object-contain p-3 shadow-sm" />
  ) : null;

  if (!qrCodeUrl) {
    return (
      <>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => { onUpload(e.target.files?.[0] ?? null); e.target.value = ""; }}
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="h-9 w-full cursor-pointer gap-1.5 text-xs hover:border-cta hover:bg-muted/70"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Uploading QR..." : "Upload QR Photo"}
        </Button>
      </>
    );
  }

  return (
    <>
      <div className="flex w-full items-center gap-2">
        {qrThumb}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setViewOpen(true)}
          className="h-9 flex-1 cursor-pointer gap-1.5 text-xs hover:border-cta"
        >
          <Eye className="h-3.5 w-3.5" />View
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setConfirmRemove(true)}
          className="h-9 flex-1 cursor-pointer gap-1.5 border-destructive/40 text-xs text-destructive hover:bg-destructive/15"
        >
          <Trash2 className="h-3.5 w-3.5" />Remove
        </Button>
      </div>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">{methodName} QR Code</DialogTitle>
          </DialogHeader>
          {qrFull}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Remove QR Photo?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove the QR photo for {methodName}? You can upload a new one afterward.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setConfirmRemove(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => { setConfirmRemove(false); onRemove(); }}
            >
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
