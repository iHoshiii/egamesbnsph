import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { createR2PresignedUploadUrl, isR2Configured } from "@/lib/r2";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import {
  ALLOWED_SURRENDER_IMAGE_TYPES,
  ALLOWED_SURRENDER_VIDEO_TYPES,
  MAX_SURRENDER_IMAGE_BYTES,
  MAX_SURRENDER_VIDEO_BYTES,
} from "@/lib/validations/surrender";

const requestSchema = z.object({
  kind: z.enum(["image", "video"]),
  contentType: z.string().min(3).max(80),
  fileSizeBytes: z.number().int().positive(),
  tag: z.string().regex(/^[a-z0-9-]+$/).max(40),
  ext: z.string().regex(/^[a-z0-9]+$/).max(10),
});

export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rl = await checkPersistentRateLimit(`surrender:upload:${user.id}`, 30, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many uploads. Wait a minute." }, { status: 429 });

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });

  const { kind, contentType, fileSizeBytes, tag, ext } = parsed.data;
  if (kind === "image") {
    if (!ALLOWED_SURRENDER_IMAGE_TYPES.includes(contentType as (typeof ALLOWED_SURRENDER_IMAGE_TYPES)[number])) {
      return NextResponse.json({ error: "Unsupported image format." }, { status: 400 });
    }
    if (fileSizeBytes > MAX_SURRENDER_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 400 });
    }
  } else {
    if (!ALLOWED_SURRENDER_VIDEO_TYPES.includes(contentType as (typeof ALLOWED_SURRENDER_VIDEO_TYPES)[number])) {
      return NextResponse.json({ error: "Unsupported video format." }, { status: 400 });
    }
    if (fileSizeBytes > MAX_SURRENDER_VIDEO_BYTES) {
      return NextResponse.json({ error: "Video must be 10 MB or smaller." }, { status: 400 });
    }
  }

  if (!isR2Configured()) {
    return NextResponse.json({ provider: "supabase" });
  }

  try {
    const key = `${user.id}/${tag}-${crypto.randomUUID()}.${ext}`;
    const signed = await createR2PresignedUploadUrl(key, contentType);
    return NextResponse.json({ provider: "r2", ...signed });
  } catch (err) {
    return NextResponse.json(
      { error: toUserErrorMessage(err, "Upload service is temporarily unavailable. Please try again.") },
      { status: 502 },
    );
  }
}
