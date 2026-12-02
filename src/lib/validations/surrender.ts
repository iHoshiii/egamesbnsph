import { z } from "zod";

export const ALLOWED_SURRENDER_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_SURRENDER_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

export const MAX_SURRENDER_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_SURRENDER_VIDEO_BYTES = 10 * 1024 * 1024;
export const MAX_SURRENDER_VIDEO_SECONDS = 25;

const safePathSchema = z
  .string()
  .min(3, "Invalid file path.")
  .max(300, "File path is too long.")
  .refine((p) => !p.includes("..") && !p.startsWith("/"), "Invalid storage path.");

function isFacebookUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.com" || host.endsWith(".fb.com");
  } catch {
    return false;
  }
}

const fbUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isFacebookUrl, "Must be a valid Facebook profile URL (facebook.com or fb.com).");

export const voteSurrenderSchema = z.object({
  transactionId: z.string().uuid(),
  choice: z.enum(["NONE", "BUYER", "SELLER", "BOTH"]),
});

export const submitSurrenderSchema = z
  .object({
    transactionId: z.string().uuid(),
    fullName: z.string().trim().min(2, "Enter your full name.").max(120),
    idFrontPath: safePathSchema,
    idBackPath: safePathSchema,
    selfieWithIdPath: safePathSchema,
    locationLat: z.number().min(-90).max(90),
    locationLng: z.number().min(-180).max(180),
    locationAccuracyM: z.number().min(0).max(100_000).nullable().optional(),
    locationTimezone: z.string().trim().max(80).nullable().optional(),
    relative1FbUrl: fbUrlSchema,
    relative1ConvoPath: safePathSchema,
    relative2FbUrl: fbUrlSchema,
    relative2ConvoPath: safePathSchema,
    pledgeVideoPath: safePathSchema,
  })
  .refine(
    (d) => d.relative1FbUrl.toLowerCase() !== d.relative2FbUrl.toLowerCase(),
    { message: "Please provide 2 different relatives' Facebook links.", path: ["relative2FbUrl"] },
  );

export const reviewSurrenderSchema = z.object({
  surrenderId: z.string().uuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().trim().max(500).default(""),
});
