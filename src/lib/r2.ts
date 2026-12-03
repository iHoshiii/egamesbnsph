import "server-only";
import {
  isR2Path,
  R2_PATH_PREFIX,
  signR2PresignedUrl,
  stripR2Prefix,
  type R2Config,
} from "@/lib/r2-sigv4";

export { isR2Path, R2_PATH_PREFIX, stripR2Prefix };

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("Cloudflare R2 is not configured.");
  }
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

export async function createR2PresignedUploadUrl(key: string, contentType: string) {
  const config = getR2Config();
  const uploadUrl = signR2PresignedUrl(config, {
    method: "PUT",
    key,
    expiresIn: 300,
    contentType,
  });
  return { uploadUrl, storagePath: `${R2_PATH_PREFIX}${key}` };
}

export async function uploadR2Object(key: string, body: ArrayBuffer, contentType: string) {
  const { uploadUrl, storagePath } = await createR2PresignedUploadUrl(key, contentType);
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body,
  });
  if (!res.ok) throw new Error(`Cloudflare R2 upload failed (${res.status}).`);
  return storagePath;
}

export async function createR2PresignedReadUrl(
  storagePath: string,
  expiresIn = 300,
): Promise<string | null> {
  if (!isR2Configured()) return null;
  try {
    const config = getR2Config();
    return signR2PresignedUrl(config, {
      method: "GET",
      key: stripR2Prefix(storagePath),
      expiresIn,
    });
  } catch {
    return null;
  }
}

export async function verifyR2ObjectExists(storagePath: string): Promise<void> {
  const config = getR2Config();
  const url = signR2PresignedUrl(config, {
    method: "HEAD",
    key: stripR2Prefix(storagePath),
    expiresIn: 60,
  });
  const res = await fetch(url, { method: "HEAD" });
  if (!res.ok) {
    throw new Error("Uploaded file could not be verified in Cloudflare R2. Please upload again.");
  }
}

export async function deleteR2Objects(storagePaths: string[]): Promise<void> {
  if (storagePaths.length === 0 || !isR2Configured()) return;
  const config = getR2Config();
  await Promise.all(
    storagePaths.map(async (storagePath) => {
      const url = signR2PresignedUrl(config, {
        method: "DELETE",
        key: stripR2Prefix(storagePath),
        expiresIn: 60,
      });
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok && res.status !== 404) {
        throw new Error(`Failed to delete R2 object (${res.status}).`);
      }
    }),
  );
}
