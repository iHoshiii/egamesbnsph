"use client";

import { useRef, useState } from "react";
import { GripVertical, ImagePlus, Video, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { MAX_LISTING_IMAGES, MAX_LISTING_VIDEOS } from "@/lib/validations/listing";
import { cn } from "@/lib/utils";

interface MediaPreview {
  previewUrl: string;
}

interface MediaUploadSectionProps {
  images: MediaPreview[];
  video: MediaPreview | null;
  onImageSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVideoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  onRemoveVideo: () => void;
  onReorderImages: (fromIndex: number, toIndex: number) => void;
  error?: string;
}

export function MediaUploadSection({
  images,
  video,
  onImageSelect,
  onVideoSelect,
  onRemoveImage,
  onRemoveVideo,
  onReorderImages,
  error,
}: MediaUploadSectionProps) {
  const dragIndexRef = useRef<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  function clearDrag() {
    dragIndexRef.current = null;
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Label className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-0.5 text-xs sm:text-sm">
            <span className="whitespace-nowrap">Photos ({images.length}/{MAX_LISTING_IMAGES})</span>
            {images.length === 0 && (
              <span className="whitespace-nowrap text-[11px] font-normal text-muted-foreground sm:text-xs">
                (at least 1 required)<span className="text-destructive" aria-hidden="true"> *</span>
              </span>
            )}
          </Label>
          {images.length < MAX_LISTING_IMAGES && (
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent sm:px-3">
              <ImagePlus className="h-4 w-4 shrink-0" />
              Add Photos
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onImageSelect} className="hidden" />
            </label>
          )}
        </div>
        {error && images.length === 0 && <p className="text-xs text-destructive">{error}</p>}

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={img.previewUrl}
                draggable
                onDragStart={(e) => {
                  dragIndexRef.current = idx;
                  setDragIndex(idx);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(idx));
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  if (dragIndexRef.current !== null && dragIndexRef.current !== idx) {
                    setOverIndex(idx);
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overIndex !== idx) setOverIndex(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const raw = e.dataTransfer.getData("text/plain");
                  const from = dragIndexRef.current ?? (raw !== "" ? Number(raw) : null);
                  if (from !== null && Number.isInteger(from) && from !== idx) {
                    onReorderImages(from, idx);
                  }
                  clearDrag();
                }}
                onDragEnd={clearDrag}
                className={cn(
                  "relative aspect-video select-none cursor-grab overflow-hidden rounded-md border bg-muted transition-all active:cursor-grabbing",
                  dragIndex === idx && "scale-95 opacity-50",
                  overIndex === idx && dragIndex !== idx && "ring-2 ring-cta",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.previewUrl}
                  alt={`Preview ${idx + 1}`}
                  draggable={false}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <span className="pointer-events-none absolute left-1 top-1 inline-flex items-center gap-0.5 rounded bg-background/85 px-1.5 py-0.5 text-[10px] font-semibold">
                  <GripVertical className="h-3 w-3" />
                  {idx === 0 ? "Cover" : idx + 1}
                </span>
                <button
                  type="button"
                  draggable={false}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => onRemoveImage(idx)}
                  className="absolute right-1 top-1 rounded-full bg-background/85 p-1 text-foreground hover:bg-destructive hover:text-white"
                  title="Remove photo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Label className="min-w-0 flex-1 text-xs sm:text-sm">Showcase Video ({video ? 1 : 0}/{MAX_LISTING_VIDEOS})</Label>
          {!video && (
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent sm:px-3">
              <Video className="h-4 w-4 shrink-0" />
              Add Video
              <input type="file" accept="video/mp4,video/webm" onChange={onVideoSelect} className="hidden" />
            </label>
          )}
        </div>

        {video && (
          <div className="relative overflow-hidden rounded-md border bg-black">
            <video src={video.previewUrl} controls className="max-h-64 w-full" />
            <button type="button" onClick={onRemoveVideo} title="Remove video" className="absolute right-2 top-2 rounded-full bg-background/90 p-1 text-foreground hover:bg-destructive hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
