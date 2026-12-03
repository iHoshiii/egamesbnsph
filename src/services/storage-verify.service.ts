import "server-only";
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function verifyStorageObjectExists(bucket: string, storagePath: string) {
  const parts = storagePath.split("/");
  const fileName = parts.pop();
  const folder = parts.join("/");
  if (!fileName || !folder) {
    throw new Error("Invalid uploaded file path.");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(bucket).list(folder, {
    limit: 5,
    search: fileName,
  });
  if (error || !data?.some((f) => f.name === fileName)) {
    throw new Error("Uploaded file could not be verified in storage. Please upload again.");
  }
}

export async function downloadAndHashStorageObject(
  bucket: string,
  storagePath: string,
): Promise<{ sha256: string; sizeBytes: number }> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(bucket).download(storagePath);
  if (error || !data) {
    throw new Error("Uploaded file could not be verified in storage. Please upload again.");
  }
  const buf = Buffer.from(await data.arrayBuffer());
  if (buf.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }
  const sha256 = createHash("sha256").update(buf).digest("hex");
  return { sha256, sizeBytes: buf.byteLength };
}
