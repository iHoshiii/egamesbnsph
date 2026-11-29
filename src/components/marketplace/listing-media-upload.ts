import { createClient } from "@/lib/supabase/client";
import type { ListingMediaInput } from "@/lib/validations/listing";

export type EditableMedia =
  | { kind: "existing"; previewUrl: string; meta: ListingMediaInput }
  | { kind: "new"; previewUrl: string; file: File };

export function buildEditablePreviewList(
  images: EditableMedia[],
  video: EditableMedia | null,
): ListingMediaInput[] {
  const list: ListingMediaInput[] = images.map((item, i) =>
    item.kind === "existing"
      ? { ...item.meta, sortOrder: i }
      : {
          mediaType: "IMAGE",
          storagePath: `pending/${i}.jpg`,
          publicUrl: "https://placeholder.local/img.jpg",
          mimeType: item.file.type || "image/jpeg",
          fileSizeBytes: item.file.size,
          sortOrder: i,
        },
  );
  if (video) {
    list.push(
      video.kind === "existing"
        ? { ...video.meta, sortOrder: list.length }
        : {
            mediaType: "VIDEO",
            storagePath: "pending/video.mp4",
            publicUrl: "https://placeholder.local/vid.mp4",
            mimeType: video.file.type || "video/mp4",
            fileSizeBytes: video.file.size,
            sortOrder: list.length,
          },
    );
  }
  return list;
}

export async function resolveEditableMedia(
  userId: string,
  images: EditableMedia[],
  video: EditableMedia | null,
): Promise<ListingMediaInput[]> {
  const finalList: ListingMediaInput[] = [];
  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    if (item.kind === "existing") {
      finalList.push({ ...item.meta, sortOrder: i });
    } else {
      const [uploaded] = await uploadMediaFiles(userId, [{ file: item.file }], null);
      finalList.push({ ...uploaded, sortOrder: i });
    }
  }
  if (video) {
    if (video.kind === "existing") {
      finalList.push({ ...video.meta, sortOrder: finalList.length });
    } else {
      const [uploaded] = await uploadMediaFiles(userId, [], { file: video.file });
      finalList.push({ ...uploaded, sortOrder: finalList.length });
    }
  }
  return finalList;
}

export function getMediaSignature(
  images: { file: File }[],
  video: { file: File } | null,
): string {
  const parts = images.map((i) => `${i.file.name}:${i.file.size}:${i.file.lastModified}`);
  if (video) {
    parts.push(`v:${video.file.name}:${video.file.size}:${video.file.lastModified}`);
  }
  return parts.join("|");
}

export function buildPreviewMedia(
  images: { file: File }[],
  video: { file: File } | null,
): ListingMediaInput[] {
  return [
    ...images.map((img, i) => ({
      mediaType: "IMAGE" as const,
      storagePath: `pending/${i}.jpg`,
      publicUrl: "https://placeholder.local/img.jpg",
      mimeType: img.file.type || "image/jpeg",
      fileSizeBytes: img.file.size,
      sortOrder: i,
    })),
    ...(video
      ? [
          {
            mediaType: "VIDEO" as const,
            storagePath: "pending/video.mp4",
            publicUrl: "https://placeholder.local/vid.mp4",
            mimeType: video.file.type || "video/mp4",
            fileSizeBytes: video.file.size,
            sortOrder: images.length,
          },
        ]
      : []),
  ];
}

export async function uploadMediaFiles(
  userId: string,
  images: { file: File }[],
  video: { file: File } | null,
): Promise<ListingMediaInput[]> {
  const supabase = createClient();
  const uploaded: ListingMediaInput[] = [];

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    const ext = img.file.name.split(".").pop() ?? "jpg";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("public-listings")
      .upload(path, img.file, { contentType: img.file.type, upsert: false });
    if (error) throw new Error(`Image upload failed: ${error.message}`);
    const { data: pub } = supabase.storage.from("public-listings").getPublicUrl(path);
    uploaded.push({
      mediaType: "IMAGE",
      storagePath: path,
      publicUrl: pub.publicUrl,
      mimeType: img.file.type,
      fileSizeBytes: img.file.size,
      sortOrder: i,
    });
  }

  if (video) {
    const ext = video.file.name.split(".").pop() ?? "mp4";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("public-listings")
      .upload(path, video.file, { contentType: video.file.type, upsert: false });
    if (error) throw new Error(`Video upload failed: ${error.message}`);
    const { data: pub } = supabase.storage.from("public-listings").getPublicUrl(path);
    uploaded.push({
      mediaType: "VIDEO",
      storagePath: path,
      publicUrl: pub.publicUrl,
      mimeType: video.file.type,
      fileSizeBytes: video.file.size,
      sortOrder: uploaded.length,
    });
  }

  return uploaded;
}
