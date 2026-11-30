"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  MAX_IMAGE_BYTES,
  MAX_LISTING_IMAGES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SECONDS,
  type ListingMediaInput,
} from "@/lib/validations/listing";
import {
  buildEditablePreviewList,
  resolveEditableMedia,
  type EditableMedia,
} from "./listing-media-upload";

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const el = document.createElement("video");
    el.preload = "metadata";
    el.onloadedmetadata = () => { URL.revokeObjectURL(el.src); resolve(el.duration); };
    el.onerror = () => { URL.revokeObjectURL(el.src); reject(new Error("Invalid video.")); };
    el.src = URL.createObjectURL(file);
  });
}

export function useEditListingMedia(initialMedia: ListingMediaInput[]) {
  const [images, setImages] = useState<EditableMedia[]>(() =>
    initialMedia
      .filter((m) => m.mediaType === "IMAGE")
      .map((m) => ({ kind: "existing", previewUrl: m.publicUrl, meta: m })),
  );
  const [video, setVideo] = useState<EditableMedia | null>(() => {
    const found = initialMedia.find((m) => m.mediaType === "VIDEO");
    return found ? { kind: "existing", previewUrl: found.publicUrl, meta: found } : null;
  });

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const remaining = MAX_LISTING_IMAGES - images.length;
    if (remaining <= 0) { toast.error(`Maximum of ${MAX_LISTING_IMAGES} images allowed.`); return; }

    const added: EditableMedia[] = [];
    for (const file of files.slice(0, remaining)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
        toast.error(`${file.name}: Only JPG, PNG, or WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: Image is too large (max 0.5 MB).`);
        continue;
      }
      added.push({ kind: "new", file, previewUrl: URL.createObjectURL(file) });
    }
    setImages((prev) => [...prev, ...added]);
  }

  async function handleVideoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_VIDEO_TYPES.includes(file.type as (typeof ALLOWED_VIDEO_TYPES)[number])) {
      toast.error("Only MP4 or WebM videos are allowed."); return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error("Video is too large (max 15 MB)."); return;
    }
    try {
      const duration = await getVideoDuration(file);
      if (duration > MAX_VIDEO_DURATION_SECONDS) {
        toast.error(`Video is ${Math.round(duration)}s long. Max duration is ${MAX_VIDEO_DURATION_SECONDS}s.`);
        return;
      }
    } catch {
      toast.error("Could not validate video duration."); return;
    }
    if (video?.kind === "new") URL.revokeObjectURL(video.previewUrl);
    setVideo({ kind: "new", file, previewUrl: URL.createObjectURL(file) });
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      if (removed?.kind === "new") URL.revokeObjectURL(removed.previewUrl);
      return copy;
    });
  }

  function removeVideo() {
    if (video?.kind === "new") URL.revokeObjectURL(video.previewUrl);
    setVideo(null);
  }

  function reorderImages(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    setImages((prev) => {
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const copy = [...prev];
      [copy[fromIndex], copy[toIndex]] = [copy[toIndex], copy[fromIndex]];
      return copy;
    });
  }

  return {
    images,
    video,
    handleImageSelect,
    handleVideoSelect,
    removeImage,
    removeVideo,
    reorderImages,
    buildPreviewList: () => buildEditablePreviewList(images, video),
    resolveUploadedMedia: (userId: string) => resolveEditableMedia(userId, images, video),
  };
}
