import { createClient } from "@/lib/supabase/client";

export const CHAT_IMAGE_PREFIX = "[IMG]";
export const ALLOWED_CHAT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadChatPhoto(userId: string, file: File): Promise<string> {
  if (!ALLOWED_CHAT_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_CHAT_IMAGE_TYPES)[number])) {
    throw new Error("Only JPG, PNG, or WebP photos are allowed.");
  }
  if (file.size > MAX_CHAT_IMAGE_BYTES) {
    throw new Error("Photo must be 5 MB or smaller.");
  }
  const supabase = createClient();
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("chat-images").upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return supabase.storage.from("chat-images").getPublicUrl(path).data.publicUrl;
}

export function encodeChatImageMessage(imageUrl: string, caption?: string): string {
  const cleanCaption = caption?.trim() ?? "";
  return cleanCaption ? `${CHAT_IMAGE_PREFIX}${imageUrl}\n${cleanCaption}` : `${CHAT_IMAGE_PREFIX}${imageUrl}`;
}

export function parseChatImageMessage(body: string): { imageUrl: string; caption: string } | null {
  if (!body.startsWith(CHAT_IMAGE_PREFIX)) return null;
  const rest = body.slice(CHAT_IMAGE_PREFIX.length);
  const nlIdx = rest.indexOf("\n");
  const imageUrl = (nlIdx === -1 ? rest : rest.slice(0, nlIdx)).trim();
  const caption = nlIdx === -1 ? "" : rest.slice(nlIdx + 1).trim();
  if (!imageUrl.startsWith("https://")) return null;
  return { imageUrl, caption };
}

// Return a friendly sidebar preview when a message contains a photo attachment.
export function formatChatPreview(body: string): string {
  const parsed = parseChatImageMessage(body);
  if (!parsed) return body;
  return parsed.caption ? `Photo: ${parsed.caption}` : "Sent a photo";
}
