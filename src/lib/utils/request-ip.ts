import "server-only";
import { headers } from "next/headers";

// Extracts best-effort client IP from proxy headers for rate limiting
export async function getRequestIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip")?.trim() || "unknown";
}
