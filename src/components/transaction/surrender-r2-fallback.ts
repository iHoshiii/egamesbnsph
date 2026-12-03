"use client";

// Same-origin upload fallback when direct browser PUT to R2 is blocked by CORS
export async function uploadSurrenderViaServer(
  file: File,
  kind: "image" | "video",
  tag: string,
  ext: string,
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  form.append("tag", tag);
  form.append("ext", ext);

  const res = await fetch("/api/surrenders/upload", { method: "POST", body: form });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(`${tag}: ${err.error ?? "Failed to upload file."}`);
  }
  const data = (await res.json()) as { storagePath?: string };
  if (!data.storagePath) throw new Error(`${tag}: Upload did not return a storage path.`);
  return data.storagePath;
}
