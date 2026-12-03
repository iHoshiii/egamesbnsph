export const LISTING_EDIT_WINDOW_MS = 30 * 60 * 1000;

import type { EditWindowStatus } from "@/types/listing";
export type { EditWindowStatus };

export function getListingEditWindow(
  createdAt: Date | string,
  status: string,
  now = Date.now(),
): EditWindowStatus {
  if (status !== "ACTIVE" && status !== "PAUSED") {
    return { canEdit: false, remainingMinutes: 0 };
  }
  const createdMs = typeof createdAt === "string" ? Date.parse(createdAt) : createdAt.getTime();
  const remainingMs = LISTING_EDIT_WINDOW_MS - (now - createdMs);
  if (remainingMs <= 0) {
    return { canEdit: false, remainingMinutes: 0 };
  }
  return {
    canEdit: true,
    remainingMinutes: Math.max(1, Math.ceil(remainingMs / 60_000)),
  };
}
