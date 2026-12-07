const CHAT_PUBLIC_PREFIX = "/storage/v1/object/public/chat-images/";

// Ensures an uploaded chat/receipt image URL belongs to our Supabase chat-images bucket and the actor
export function extractOwnedChatImagePath(rawUrl: string, ownerUserId: string): string {
  const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseBase) throw new Error("Storage configuration is missing.");

  let parsed: URL;
  let expectedOrigin: string;
  try {
    parsed = new URL(rawUrl);
    expectedOrigin = new URL(supabaseBase).origin;
  } catch {
    throw new Error("Invalid receipt or proof image URL.");
  }

  if (parsed.origin !== expectedOrigin || !parsed.pathname.startsWith(CHAT_PUBLIC_PREFIX)) {
    throw new Error("Proof image must be uploaded directly through this platform.");
  }

  const objectPath = decodeURIComponent(parsed.pathname.slice(CHAT_PUBLIC_PREFIX.length));
  if (!objectPath.startsWith(`${ownerUserId}/`) || objectPath.includes("..")) {
    throw new Error("Invalid proof file ownership.");
  }
  return objectPath;
}
