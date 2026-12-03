"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { toggleListingBookmark } from "@/services/bookmark.service";

export async function toggleBookmarkAction(listingId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(listingId).success) {
    return { error: "Invalid listing ID." };
  }

  try {
    const result = await toggleListingBookmark(user.id, listingId);
    revalidatePath(`/listings/${listingId}`);
    revalidatePath("/dashboard");
    revalidatePath("/bookmarks");
    return result;
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to update bookmark." };
  }
}
