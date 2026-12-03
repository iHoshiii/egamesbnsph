import { afterEach, describe, expect, it } from "vitest";
import { extractOwnedChatImagePath } from "./chat-storage-path";

describe("extractOwnedChatImagePath", () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
  });

  it("accepts owned chat-images URLs from our Supabase origin", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    const path = extractOwnedChatImagePath(
      "https://abc.supabase.co/storage/v1/object/public/chat-images/midman-1/receipt.png",
      "midman-1",
    );
    expect(path).toBe("midman-1/receipt.png");
  });

  it("rejects external domains, wrong user folders, and path traversal", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    expect(() =>
      extractOwnedChatImagePath("https://evil.com/storage/v1/object/public/chat-images/midman-1/r.png", "midman-1"),
    ).toThrow();
    expect(() =>
      extractOwnedChatImagePath("https://abc.supabase.co/storage/v1/object/public/chat-images/other/r.png", "midman-1"),
    ).toThrow();
    expect(() =>
      extractOwnedChatImagePath("https://abc.supabase.co/storage/v1/object/public/chat-images/midman-1/../other/r.png", "midman-1"),
    ).toThrow();
  });
});
