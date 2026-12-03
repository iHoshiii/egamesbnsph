export const MESSAGE_TIME_GAP_MS = 15 * 60 * 1000;

export function formatListingAge(
  createdAt: Date | string,
  nowMs: number = Date.now(),
): string {
  const ts = typeof createdAt === "string" ? Date.parse(createdAt) : createdAt.getTime();
  if (Number.isNaN(ts)) return "";
  const totalMinutes = Math.max(0, Math.floor((nowMs - ts) / 60_000));
  if (totalMinutes < 60) {
    return `${totalMinutes} ${totalMinutes === 1 ? "min" : "mins"} ago`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    return `${totalHours} ${totalHours === 1 ? "hr" : "hrs"} ago`;
  }
  const totalDays = Math.floor(totalHours / 24);
  return `${totalDays} ${totalDays === 1 ? "day" : "days"} ago`;
}

export function formatShortRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const diffMs = Math.max(0, Date.now() - Date.parse(iso));
  if (Number.isNaN(diffMs)) return "";

  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w`;
}

export function formatChatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  });
}
