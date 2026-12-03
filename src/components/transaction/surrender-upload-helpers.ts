"use client";

import { createClient } from "@/lib/supabase/client";
import { compressImageFile, getVideoDurationSeconds } from "@/lib/utils/media-compress";
import { uploadSurrenderViaServer } from "./surrender-r2-fallback";
import {
  ALLOWED_SURRENDER_IMAGE_TYPES,
  ALLOWED_SURRENDER_VIDEO_TYPES,
  MAX_SURRENDER_IMAGE_BYTES,
  MAX_SURRENDER_VIDEO_BYTES,
  MAX_SURRENDER_VIDEO_SECONDS,
} from "@/lib/validations/surrender";

export interface CapturedGps {
  lat: number;
  lng: number;
  accuracyM: number | null;
  timezone: string | null;
  label: string | null;
}

export function captureDeviceGps(): Promise<CapturedGps> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Your browser does not support GPS location sharing."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let label: string | null = null;
        try {
          const res = await fetch(`/api/surrenders/reverse-geocode?lat=${lat}&lng=${lng}`);
          if (res.ok) label = ((await res.json()) as { label?: string | null }).label ?? null;
        } catch {
          label = null;
        }
        resolve({
          lat,
          lng,
          accuracyM: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
          label,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error("Location permission denied. Please allow GPS location in your browser."));
          return;
        }
        reject(new Error("Could not capture GPS location. Turn on device location and try again."));
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });
}

export async function uploadSurrenderFile(
  userId: string,
  file: File,
  kind: "image" | "video",
  tag: string,
): Promise<string> {
  let uploadFile = file;
  if (kind === "image") {
    if (!ALLOWED_SURRENDER_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_SURRENDER_IMAGE_TYPES)[number])) {
      throw new Error(`${tag}: Only JPG, PNG, or WebP images are allowed.`);
    }
    uploadFile = await compressImageFile(file, 1280, 0.78);
    if (uploadFile.size > MAX_SURRENDER_IMAGE_BYTES) {
      throw new Error(`${tag}: Image must be 5 MB or smaller.`);
    }
  } else {
    if (!ALLOWED_SURRENDER_VIDEO_TYPES.includes(file.type as (typeof ALLOWED_SURRENDER_VIDEO_TYPES)[number])) {
      throw new Error(`${tag}: Only MP4, MOV, or WebM videos are allowed.`);
    }
    if (file.size > MAX_SURRENDER_VIDEO_BYTES) {
      throw new Error(`${tag}: Video must be 10 MB or smaller.`);
    }
    const duration = await getVideoDurationSeconds(file);
    if (duration > MAX_SURRENDER_VIDEO_SECONDS + 0.5) {
      throw new Error(`${tag}: Video must be ${MAX_SURRENDER_VIDEO_SECONDS} seconds or shorter.`);
    }
  }

  const ext = uploadFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || (kind === "video" ? "mp4" : "jpg");
  const signRes = await fetch("/api/surrenders/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, contentType: uploadFile.type, fileSizeBytes: uploadFile.size, tag, ext }),
  });
  if (!signRes.ok) {
    const err = (await signRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(`${tag}: ${err.error ?? "Upload authorization failed."}`);
  }
  const signed = (await signRes.json()) as { provider: "r2" | "supabase"; uploadUrl?: string; storagePath?: string };
  if (signed.provider === "r2" && signed.uploadUrl && signed.storagePath) {
    try {
      const putRes = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": uploadFile.type },
        body: uploadFile,
      });
      if (!putRes.ok) throw new Error(`${tag}: Failed to upload to Cloudflare R2.`);
      return signed.storagePath;
    } catch {
      return uploadSurrenderViaServer(uploadFile, kind, tag, ext);
    }
  }

  const supabase = createClient();
  const path = `${userId}/${tag}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("private-surrenders")
    .upload(path, uploadFile, { contentType: uploadFile.type });
  if (error) throw new Error(`${tag}: ${error.message}`);
  return path;
}

export function captureVideoFrameAsJpeg(
  video: HTMLVideoElement,
  stampTimestamp: boolean,
): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) { reject(new Error("Canvas unavailable.")); return; }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    if (stampTimestamp) {
      const stamp = `egamesbnsph | ${new Date().toLocaleString()}`;
      const fontSize = Math.max(18, Math.round(canvas.width * 0.025));
      ctx.font = `600 ${fontSize}px sans-serif`;
      const pad = Math.round(fontSize * 0.6);
      const textWidth = ctx.measureText(stamp).width;
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(pad, canvas.height - fontSize - pad * 2.2, textWidth + pad * 2, fontSize + pad * 1.4);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(stamp, pad * 2, canvas.height - pad * 1.2);
    }

    canvas.toBlob((blob) => {
      if (!blob) { reject(new Error("Failed to capture photo.")); return; }
      resolve(new File([blob], `capture-${Date.now()}.jpg`, { type: "image/jpeg" }));
    }, "image/jpeg", 0.9);
  });
}

export async function validateSurrenderVideoFile(file: File): Promise<void> {
  if (file.size > MAX_SURRENDER_VIDEO_BYTES) {
    throw new Error("Pledge video must be 10 MB or smaller. Use Record Video for automatic compression.");
  }
  const dur = await getVideoDurationSeconds(file);
  if (dur > MAX_SURRENDER_VIDEO_SECONDS + 0.5) {
    throw new Error(`Pledge video must be ${MAX_SURRENDER_VIDEO_SECONDS} seconds or shorter.`);
  }
}
