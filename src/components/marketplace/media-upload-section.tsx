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
        <div className="flex items-center justify-between">
          <Label>
            Photos ({images.length}/{MAX_LISTING_IMAGES})
            {images.length === 0 && (
              <>
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  (at least 1 required)
                </span>
                <span className="text-destructive" aria-hidden="true"> *</span>
              </>
            )}
          </Label>
          {images.length < MAX_LISTING_IMAGES && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent">
              <ImagePlus className="h-4 w-4" />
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
        <div className="flex items-center justify-between">
          <Label>Showcase Video ({video ? 1 : 0}/{MAX_LISTING_VIDEOS})</Label>
          {!video && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent">
              <Video className="h-4 w-4" />
              Add Video
              <input type="file" accept="video/mp4,video/webm" onChange={onVideoSelect} className="hidden" />
            </label>
          )}
        </div>

        {video && (
          <div className="relative overflow-hidden rounded-md border bg-black">
            <video src={video.previewUrl} controls className="max-h-64 w-full" />
            <button
              type="button"
              onClick={onRemoveVideo}
              className="absolute right-2 top-2 rounded-full bg-background/90 p-1 text-foreground hover:bg-destructive hover:text-white"
              title="Remove video"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
