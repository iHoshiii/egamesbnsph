"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type SurrenderPreviewItem =
  | { kind: "image"; title: string; url: string }
  | { kind: "map"; title: string; lat: number; lng: number; accuracyM: number | null };

interface SurrenderPreviewModalProps {
  preview: SurrenderPreviewItem | null;
  onClose: () => void;
}

export function SurrenderPreviewModal({ preview, onClose }: SurrenderPreviewModalProps) {
  const mapEmbedUrl =
    preview?.kind === "map"
      ? `https://maps.google.com/maps?q=${preview.lat},${preview.lng}&z=15&output=embed`
      : null;

  return (
    <Dialog open={Boolean(preview)} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90dvh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{preview?.title}</DialogTitle>
        </DialogHeader>
        {preview?.kind === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview.url}
            alt={preview.title}
            className="max-h-[75dvh] w-full rounded-md bg-black/40 object-contain"
          />
        )}
        {preview?.kind === "map" && mapEmbedUrl && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              {preview.lat.toFixed(5)}, {preview.lng.toFixed(5)}
              {preview.accuracyM !== null ? ` (Accuracy: ~${Math.round(preview.accuracyM)}m)` : ""}
            </p>
            <iframe
              title={preview.title}
              src={mapEmbedUrl}
              className="h-[60dvh] w-full rounded-md border"
              loading="lazy"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
