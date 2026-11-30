// Allows only same-origin relative paths and blocks open redirects
export function getSafeRedirectPath(
  next: unknown,
  fallback = "/dashboard",
): string {
  if (typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n\t\\]/.test(trimmed)) return fallback;
  return trimmed;
}
