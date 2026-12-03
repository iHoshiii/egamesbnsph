import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { isR2Configured, uploadR2Object } from "@/lib/r2";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import {
  ALLOWED_SURRENDER_IMAGE_TYPES,
  ALLOWED_SURRENDER_VIDEO_TYPES,
  MAX_SURRENDER_IMAGE_BYTES,
  MAX_SURRENDER_VIDEO_BYTES,
} from "@/lib/validations/surrender";

// Same-origin R2 upload fallback when browser CORS blocks direct presigned PUT (e.g. dev tunnels)
export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rl = await checkPersistentRateLimit(`surrender:upload:${user.id}`, 30, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many uploads. Wait a minute." }, { status: 429 });
  if (!isR2Configured()) {
    return NextResponse.json({ error: "File uploads are temporarily unavailable. Please try again later." }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  const tag = String(form?.get("tag") ?? "");
  const ext = String(form?.get("ext") ?? "");

  if (!(file instanceof File) || (kind !== "image" && kind !== "video")) {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }
  if (!/^[a-z0-9-]{1,40}$/.test(tag) || !/^[a-z0-9]{1,10}$/.test(ext)) {
    return NextResponse.json({ error: "Invalid file metadata." }, { status: 400 });
  }

  const contentType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (kind === "image") {
    if (!ALLOWED_SURRENDER_IMAGE_TYPES.includes(contentType as (typeof ALLOWED_SURRENDER_IMAGE_TYPES)[number])) {
      return NextResponse.json({ error: "Unsupported image format." }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_SURRENDER_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 400 });
    }
  } else {
    if (!ALLOWED_SURRENDER_VIDEO_TYPES.includes(contentType as (typeof ALLOWED_SURRENDER_VIDEO_TYPES)[number])) {
      return NextResponse.json({ error: "Unsupported video format." }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_SURRENDER_VIDEO_BYTES) {
      return NextResponse.json({ error: "Video must be 10 MB or smaller." }, { status: 400 });
    }
  }

  try {
    const key = `${user.id}/${tag}-${crypto.randomUUID()}.${ext}`;
    const storagePath = await uploadR2Object(key, await file.arrayBuffer(), contentType);
    return NextResponse.json({ storagePath });
  } catch (err) {
    return NextResponse.json(
      { error: toUserErrorMessage(err, "Could not upload the file. Please try again.") },
      { status: 502 },
    );
  }
}
